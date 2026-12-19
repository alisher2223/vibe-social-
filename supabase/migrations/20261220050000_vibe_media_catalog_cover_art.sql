update public.media_titles set cover_url = case title
 when 'Атака титанов' then 'https://static.posters.cz/image/750/attack-on-titan-shingeki-no-kyojin-key-art-i22808.jpg'
 when 'Магическая битва' then 'https://d2ueuvlup6lbue.cloudfront.net/variants/production/store/fitpad/520/728/8hen0n38pr06t6kukt1rk7ow5p51/_.jpg'
 when 'Семья шпиона' then 'https://cdn.ananasposter.ru/image/cache/catalog/poster/anime/77/45699-1000x830.jpg'
 when 'Фрирен, провожающая в последний путь' then 'https://www.idolmedia.ru/upload/img_cache/a4c/a4ce4ad8504dccd26dfd630bd306b96d_cropped_510x721.webp'
 when 'Аварийная посадка любви' then 'https://miro.medium.com/1%2A5eyJppvEqBLYGXEBMu1-ZA.jpeg'
 when 'Королева слёз' then 'https://pimg.mk.co.kr/news/cms/202404/26/news-p.v1.20240426.8cee9db5dd6445a6b899d4328bd0cf69_P1.png'
 when 'One Piece' then 'https://www.crossword.in/cdn/shop/files/one-piece-01-romance-dawn-volume-1-paperback-eiichiro-oda-paperback-oda-eiichiro-bk0429151-40738146418905.jpg?v=1775117697'
 when 'Берсерк' then 'https://i5.walmartimages.com/seo/Berserk-Volume-1-Paperback_d812aed1-0f28-433e-9a21-a68a18b869f4.116bbf68d634664d9e15f62ae4dc730b.jpeg?odnBg=FFFFFF&odnHeight=768&odnWidth=768'
 when 'Человек-бензопила' then 'https://www.pulsar.ua/files/webp/img_products/full_______________-__________________-2.webp'
 when 'Интерстеллар' then 'https://lp.p.pia.jp/shared/materials/d7d934a2-45f7-11e8-8239-fbb52deff1d6/origin.jpg'
 when 'Начало' then 'https://static.kinoafisha.info/k/movie_posters/800x1200/upload/movie_posters/8/0/0/7794008/80effb069c0c4fb6e54e1d3b2220d81d.jpg'
 when 'Человек-паук: Через вселенные' then 'https://www.mostkino.dp.ua/upload/10016/poster/poster-1684752002.jpg'
 else cover_url end,
 updated_at=now()
where title in ('Атака титанов','Магическая битва','Семья шпиона','Фрирен, провожающая в последний путь','Аварийная посадка любви','Королева слёз','One Piece','Берсерк','Человек-бензопила','Интерстеллар','Начало','Человек-паук: Через вселенные');
