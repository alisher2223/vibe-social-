import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: cors });
const aliasFor = (username: string) => username.toLowerCase() + "@users.vibe.app";
const digestHex = async (value: string) => {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return reply(500, { error: "Auth service is not configured" });
    const body = await req.json();
    const action = body?.action;
    const username = String(body?.username ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    if (!/^[a-z0-9_]{3,24}$/.test(username)) return reply(400, { error: "Логин: 3–24 символа, латинские буквы, цифры и _." });
    if (password.length < 8 || password.length > 72) return reply(400, { error: "Пароль должен содержать от 8 до 72 символов." });
    if (action !== "signup" && action !== "login") return reply(400, { error: "Неизвестное действие." });
    const serviceClient = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    const ipFingerprint = await digestHex("vibe-auth-ip:" + ip);
    const accountFingerprint = await digestHex("vibe-auth-account:" + ip + ":" + username);
    const { data: ipAllowed, error: ipLimitError } = await serviceClient.rpc("consume_vibe_auth_rate_limit", { p_fingerprint: ipFingerprint, p_limit: 60, p_window_seconds: 900 });
    if (ipLimitError) { console.error("VIBE auth rate limit error:", ipLimitError.message); return reply(503, { error: "Сервис входа временно недоступен. Попробуй позже." }); }
    if (!ipAllowed) return reply(429, { error: "Слишком много попыток с этого подключения. Попробуй через 15 минут." });
    const { data: accountAllowed, error: accountLimitError } = await serviceClient.rpc("consume_vibe_auth_rate_limit", { p_fingerprint: accountFingerprint, p_limit: 8, p_window_seconds: 900 });
    if (accountLimitError) { console.error("VIBE account rate limit error:", accountLimitError.message); return reply(503, { error: "Сервис входа временно недоступен. Попробуй позже." }); }
    if (!accountAllowed) return reply(429, { error: "Слишком много попыток для этого логина. Подожди 15 минут." });
    const authEmail = aliasFor(username);
    const publicClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    if (action === "signup") {
      const displayName = String(body?.display_name ?? "").trim();
      if (displayName.length < 2 || displayName.length > 50) return reply(400, { error: "Имя должно содержать от 2 до 50 символов." });
      const { data, error } = await serviceClient.auth.admin.createUser({ email: authEmail, password, email_confirm: true, user_metadata: { display_name: displayName, username } });
      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("already") || msg.includes("exists") || msg.includes("duplicate")) return reply(409, { error: "Этот логин уже занят. Выбери другой." });
        console.error("VIBE signup error:", error.message);
        return reply(400, { error: "Не удалось создать аккаунт. Проверь данные и попробуй ещё раз." });
      }
      const { data: login, error: loginError } = await publicClient.auth.signInWithPassword({ email: authEmail, password });
      if (loginError || !login.session) {
        console.error("VIBE signup session error:", loginError?.message);
        return reply(500, { error: "Аккаунт создан, но автоматический вход не завершился. Войди с тем же логином и паролем." });
      }
      return reply(200, { session: login.session, user: data.user });
    }
    const { data, error } = await publicClient.auth.signInWithPassword({ email: authEmail, password });
    if (error || !data.session) return reply(401, { error: "Неверный логин или пароль." });
    return reply(200, { session: data.session, user: data.user });
  } catch (error) {
    console.error("VIBE auth request failed:", error);
    return reply(400, { error: "Не удалось обработать запрос. Проверь введённые данные." });
  }
});