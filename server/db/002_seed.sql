INSERT INTO users (name,email,password_hash,role,is_verified,is_active,guardian_consent) VALUES
('Admin Demo','admin@glb.test','{{PASSWORD_HASH}}','admin',1,1,0),
('Guru Demo','guru@glb.test','{{PASSWORD_HASH}}','guru',1,1,0),
('Siswa Demo','siswa@glb.test','{{PASSWORD_HASH}}','siswa',1,1,1);

INSERT INTO topics (id,slug,title,objectives,sort) VALUES
(1,'glb','Gerak Lurus Beraturan (GLB)','Menjelaskan ciri GLB; membedakan jarak dengan perpindahan dan kelajuan dengan kecepatan; menghitung posisi dengan x = x0 + v t; membaca grafik x-t dan v-t GLB.',1),
(2,'glbb','Gerak Lurus Berubah Beraturan (GLBB)','Menjelaskan ciri GLBB; menghitung kecepatan dan posisi dengan v = v0 + a t dan x = x0 + v0 t + 1/2 a t^2; membaca grafik x-t dan v-t GLBB; menerapkan GLBB pada gerak jatuh bebas.',2),
(3,'parabola','Gerak Parabola','Menguraikan kecepatan awal menjadi komponen horizontal dan vertikal; menghitung waktu terbang, tinggi maksimum, dan jangkauan; menjelaskan gerak parabola sebagai gabungan GLB dan GLBB.',3);

INSERT INTO materials (id,topic_id,title,sections,status,updated_by) VALUES
(1,1,'Materi GLB','[
{"heading":"Konsep GLB","body":"Gerak lurus beraturan (GLB) adalah gerak benda pada lintasan lurus dengan kecepatan tetap. Karena kecepatannya tetap, percepatan benda sama dengan nol. Contohnya eskalator yang bergerak stabil atau kereta yang melaju konstan di rel lurus.","media":[]},
{"heading":"Rumus dan Satuan","body":"Posisi benda pada waktu t dihitung dengan x = x0 + v t. Arti simbol: x adalah posisi akhir (meter, m), x0 adalah posisi awal (m), v adalah kecepatan (meter per sekon, m/s), dan t adalah waktu (sekon, s). Grafik x-t berbentuk garis lurus miring, sedangkan grafik v-t berbentuk garis lurus mendatar.","media":[]},
{"heading":"Jarak dan Perpindahan, Kelajuan dan Kecepatan","body":"Jarak adalah panjang seluruh lintasan yang ditempuh (skalar, selalu positif). Perpindahan adalah perubahan posisi dari awal ke akhir (vektor, punya arah). Kelajuan adalah jarak per waktu (skalar), sedangkan kecepatan adalah perpindahan per waktu (vektor). Pada GLB satu arah, nilai kelajuan sama dengan besar kecepatan.","media":[]},
{"heading":"Contoh Soal","body":"Sebuah eskalator bergerak dengan kecepatan tetap 0,5 m/s. Berapa jarak yang ditempuh seseorang yang berdiri di atasnya selama 24 s? Jawab: x = v t = 0,5 x 24 = 12 m.","media":[]}
]','published',2),
(2,2,'Materi GLBB','[
{"heading":"Konsep GLBB","body":"Gerak lurus berubah beraturan (GLBB) adalah gerak benda pada lintasan lurus dengan percepatan tetap, sehingga kecepatannya berubah secara teratur. Bila kecepatan bertambah disebut dipercepat, bila berkurang disebut diperlambat (percepatan bernilai negatif terhadap arah gerak).","media":[]},
{"heading":"Rumus dan Satuan","body":"v = v0 + a t; x = x0 + v0 t + 1/2 a t^2; v^2 = v0^2 + 2 a (x - x0). Arti simbol: v kecepatan akhir (m/s), v0 kecepatan awal (m/s), a percepatan (meter per sekon kuadrat, m/s^2), t waktu (s), x posisi akhir (m), x0 posisi awal (m). Grafik v-t berupa garis lurus miring dan grafik x-t berupa kurva parabola.","media":[]},
{"heading":"Jarak dan Perpindahan, Kelajuan dan Kecepatan","body":"Pada GLBB yang berbalik arah (misalnya bola dilempar ke atas), jarak tidak sama dengan besar perpindahan, dan kelajuan tidak sama dengan besar kecepatan. Perpindahan dan kecepatan memiliki arah (tanda positif atau negatif), sedangkan jarak dan kelajuan hanya bernilai positif.","media":[]},
{"heading":"Gerak Jatuh Bebas","body":"Jatuh bebas adalah GLBB dengan v0 = 0 dan percepatan gravitasi g = 9,8 m/s^2 (hambatan udara diabaikan). Kecepatan setelah t sekon: v = g t, dan jarak jatuh: h = 1/2 g t^2.","media":[]},
{"heading":"Contoh Soal","body":"Sebuah sepeda motor mulai dari diam dan dipercepat 2,5 m/s^2 selama 4 s. Kecepatan akhir: v = 0 + 2,5 x 4 = 10 m/s. Jarak yang ditempuh: x = 1/2 x 2,5 x 4^2 = 20 m.","media":[]}
]','published',2),
(3,3,'Materi Gerak Parabola','[
{"heading":"Konsep Gerak Parabola","body":"Gerak parabola adalah gabungan dua gerak yang saling tegak lurus: GLB pada arah horizontal dan GLBB pada arah vertikal (percepatan g ke bawah). Lintasan benda berbentuk parabola.","media":[]},
{"heading":"Rumus dan Satuan","body":"Komponen kecepatan awal: v0x = v0 cos(theta) dan v0y = v0 sin(theta) (m/s). Posisi: x = v0x t dan y = h0 + v0y t - 1/2 g t^2. Arti simbol: v0 kecepatan awal (m/s), theta sudut elevasi (derajat), h0 tinggi awal (m), g percepatan gravitasi 9,8 m/s^2, t waktu (s). Tinggi maksimum dari titik awal: v0y^2 / (2 g).","media":[]},
{"heading":"Jarak dan Perpindahan, Kelajuan dan Kecepatan","body":"Jarak adalah panjang lintasan melengkung yang ditempuh, sedangkan perpindahan adalah garis lurus dari titik awal ke titik akhir. Di titik tertinggi komponen kecepatan vertikal bernilai nol, tetapi kelajuan benda tidak nol karena komponen horizontal tetap ada.","media":[]},
{"heading":"Contoh Soal","body":"Bola ditendang dengan kecepatan 20 m/s pada sudut 30 derajat dari tanah (g = 9,8 m/s^2). Komponen vertikal v0y = 20 sin 30 = 10 m/s. Waktu terbang = 2 x 10 / 9,8 = 2,04 s. Jangkauan = 20 cos 30 x 2,04 = 35,35 m.","media":[]}
]','published',2);

INSERT INTO examples (topic_id,title,story,known,question,solution,simplification,sim_type,sim_params) VALUES
(1,'Eskalator di pusat perbelanjaan','Sebuah eskalator di pusat perbelanjaan bergerak dengan kecepatan tetap. Seorang pengunjung berdiri diam di atasnya.','{"v":"0,5 m/s","t":"24 s","x0":"0 m"}','Berapa jarak yang ditempuh pengunjung selama 24 s?','["Gunakan x = x0 + v t.","x = 0 + 0,5 x 24","x = 12 m"]','Kecepatan eskalator dianggap benar-benar tetap dan lintasannya lurus.','glb','{"x0":0,"v":0.5,"t":24}'),
(1,'Kereta di rel lurus','Sebuah kereta melaju di rel lurus dengan kecepatan tetap 25 m/s selama 2 menit.','{"v":"25 m/s","t":"120 s","x0":"0 m"}','Berapa jarak yang ditempuh kereta?','["Ubah 2 menit menjadi 120 s.","x = v t = 25 x 120","x = 3000 m (3 km)"]','Kereta dianggap bergerak dengan kecepatan konstan di lintasan yang lurus sempurna.','glb','{"x0":0,"v":25,"t":120}'),
(2,'Sepeda motor di lampu hijau','Sebuah sepeda motor yang semula diam bergerak dengan percepatan tetap saat lampu lalu lintas menyala hijau, dengan tetap mematuhi batas kecepatan.','{"v0":"0 m/s","a":"2,5 m/s^2","t":"4 s"}','Berapa kecepatan dan jarak tempuh motor setelah 4 s?','["v = v0 + a t = 0 + 2,5 x 4 = 10 m/s","x = v0 t + 1/2 a t^2 = 1/2 x 2,5 x 16","x = 20 m"]','Percepatan dianggap tetap, jalan lurus dan datar, hambatan udara diabaikan.','glbb','{"x0":0,"v0":0,"a":2.5,"t":4}'),
(2,'Mangga jatuh dari pohon','Sebuah mangga matang lepas dari tangkainya dan jatuh bebas dari keadaan diam.','{"v0":"0 m/s","a":"9,8 m/s^2","t":"1 s"}','Berapa kecepatan dan jarak jatuh mangga setelah 1 s?','["v = g t = 9,8 x 1 = 9,8 m/s","h = 1/2 g t^2 = 1/2 x 9,8 x 1","h = 4,9 m"]','Hambatan udara diabaikan dan percepatan gravitasi dianggap tetap 9,8 m/s^2.','glbb','{"x0":0,"v0":0,"a":9.8,"t":1}'),
(3,'Tendangan bola di lapangan','Seorang pemain menendang bola di lapangan terbuka yang aman dengan kecepatan awal 20 m/s dan sudut 30 derajat dari tanah.','{"v0":"20 m/s","thetaDeg":"30 derajat","h0":"0 m","g":"9,8 m/s^2"}','Berapa waktu terbang, tinggi maksimum, dan jangkauan bola?','["v0y = 20 sin 30 = 10 m/s dan v0x = 20 cos 30 = 17,32 m/s","Waktu terbang = 2 v0y / g = 20 / 9,8 = 2,04 s","Tinggi maksimum = v0y^2 / (2 g) = 100 / 19,6 = 5,10 m","Jangkauan = v0x x t = 17,32 x 2,04 = 35,35 m"]','Hambatan udara diabaikan; bola dianggap titik dan ditendang dari permukaan tanah.','parabola','{"v0":20,"thetaDeg":30,"h0":0,"g":9.8}'),
(3,'Bola menggelinding dari tepi meja','Sebuah bola kecil menggelinding mendatar di atas meja setinggi 0,8 m dan meninggalkan tepi meja dengan kecepatan 1,5 m/s.','{"v0":"1,5 m/s","thetaDeg":"0 derajat","h0":"0,8 m","g":"9,8 m/s^2"}','Berapa waktu bola sampai di lantai dan jarak mendatar dari tepi meja?','["Arah vertikal: h0 = 1/2 g t^2, sehingga t = akar(2 x 0,8 / 9,8) = 0,404 s","Arah horizontal: x = v0 t = 1,5 x 0,404","x = 0,61 m"]','Hambatan udara dan gesekan di tepi meja diabaikan; bola dianggap titik.','parabola','{"v0":1.5,"thetaDeg":0,"h0":0.8,"g":9.8}');

INSERT INTO questions (id,topic_id,type,prompt,options,answer_key,explanation,created_by) VALUES
(1,1,'mc','Ciri utama gerak lurus beraturan (GLB) adalah ....','[{"id":"a","text":"Kecepatan tetap pada lintasan lurus"},{"id":"b","text":"Percepatan tetap tidak nol"},{"id":"c","text":"Lintasan berbentuk parabola"},{"id":"d","text":"Kecepatan selalu bertambah"}]','a','GLB adalah gerak pada lintasan lurus dengan kecepatan tetap, sehingga percepatannya nol.',2),
(2,1,'numeric','Benda bergerak lurus dengan kecepatan tetap 5 m/s dari x0 = 0. Berapa posisinya (m) setelah 12 s?',NULL,'60','x = x0 + v t = 0 + 5 x 12 = 60 m.',2),
(3,1,'numeric','Benda berada di x0 = 10 m dan bergerak dengan kecepatan tetap 3 m/s. Berapa posisinya (m) setelah 5 s?',NULL,'25','x = 10 + 3 x 5 = 25 m.',2),
(4,1,'mc','Grafik kecepatan terhadap waktu (v-t) pada GLB berbentuk ....','[{"id":"a","text":"Garis lurus mendatar"},{"id":"b","text":"Garis lurus miring naik"},{"id":"c","text":"Kurva parabola"},{"id":"d","text":"Garis tegak lurus"}]','a','Kecepatan GLB tetap, sehingga grafik v-t berupa garis mendatar.',2),
(5,1,'numeric','Sebuah mobil menempuh 150 m dalam 30 s dengan kecepatan tetap. Berapa kecepatannya (m/s)?',NULL,'5','v = x / t = 150 / 30 = 5 m/s.',2),
(6,1,'mc','Satuan SI untuk kecepatan adalah ....','[{"id":"a","text":"m"},{"id":"b","text":"m/s"},{"id":"c","text":"m/s^2"},{"id":"d","text":"s"}]','b','Kecepatan = jarak / waktu, sehingga satuannya meter per sekon (m/s).',2),
(7,1,'numeric','Kecepatan sebuah kereta 72 km/jam. Nyatakan dalam m/s.',NULL,'20','72 km/jam = 72 x 1000 / 3600 = 20 m/s.',2),
(8,1,'mc','Seorang berjalan 4 m ke timur lalu 4 m kembali ke barat. Perpindahan totalnya adalah ....','[{"id":"a","text":"8 m"},{"id":"b","text":"4 m"},{"id":"c","text":"0 m"},{"id":"d","text":"2 m"}]','c','Posisi akhir sama dengan posisi awal, sehingga perpindahan 0 m (jarak yang ditempuh 8 m).',2),
(9,1,'numeric','Benda di x0 = 100 m bergerak dengan kecepatan tetap -4 m/s (arah negatif). Berapa posisinya (m) setelah 10 s?',NULL,'60','x = 100 + (-4)(10) = 60 m.',2),
(10,1,'mc','Perbedaan kelajuan dan kecepatan yang benar adalah ....','[{"id":"a","text":"Kelajuan vektor, kecepatan skalar"},{"id":"b","text":"Kelajuan skalar, kecepatan vektor"},{"id":"c","text":"Keduanya vektor"},{"id":"d","text":"Keduanya skalar"}]','b','Kelajuan hanya punya besar (skalar), kecepatan punya besar dan arah (vektor).',2),
(11,1,'numeric','Berapa waktu (s) yang dibutuhkan untuk menempuh 360 m dengan kecepatan tetap 12 m/s?',NULL,'30','t = x / v = 360 / 12 = 30 s.',2),
(12,1,'mc','Pada grafik posisi terhadap waktu (x-t) GLB, kemiringan (gradien) garis menyatakan ....','[{"id":"a","text":"Percepatan"},{"id":"b","text":"Kecepatan"},{"id":"c","text":"Jarak"},{"id":"d","text":"Waktu"}]','b','Gradien x-t = perubahan posisi per waktu = kecepatan.',2),

(13,2,'mc','Ciri utama gerak lurus berubah beraturan (GLBB) adalah ....','[{"id":"a","text":"Kecepatan tetap"},{"id":"b","text":"Percepatan tetap"},{"id":"c","text":"Posisi tetap"},{"id":"d","text":"Percepatan selalu nol"}]','b','GLBB memiliki percepatan tetap sehingga kecepatan berubah secara teratur.',2),
(14,2,'numeric','Benda mulai dari diam dengan percepatan 2 m/s^2. Berapa kecepatannya (m/s) setelah 5 s?',NULL,'10','v = v0 + a t = 0 + 2 x 5 = 10 m/s.',2),
(15,2,'numeric','Benda dengan v0 = 5 m/s dipercepat 3 m/s^2. Berapa kecepatannya (m/s) setelah 4 s?',NULL,'17','v = 5 + 3 x 4 = 17 m/s.',2),
(16,2,'numeric','Benda mulai dari diam dengan percepatan 2 m/s^2. Berapa jarak tempuhnya (m) dalam 6 s?',NULL,'36','x = 1/2 a t^2 = 1/2 x 2 x 36 = 36 m.',2),
(17,2,'numeric','Benda dengan v0 = 10 m/s dan a = 2 m/s^2. Berapa jarak tempuhnya (m) dalam 3 s?',NULL,'39','x = v0 t + 1/2 a t^2 = 30 + 9 = 39 m.',2),
(18,2,'mc','Luas daerah di bawah grafik v-t menyatakan ....','[{"id":"a","text":"Percepatan"},{"id":"b","text":"Perpindahan"},{"id":"c","text":"Waktu"},{"id":"d","text":"Massa"}]','b','Luas di bawah grafik v-t sama dengan perpindahan.',2),
(19,2,'numeric','Mobil bergerak 20 m/s lalu direm dengan percepatan -4 m/s^2. Berapa waktu (s) hingga berhenti?',NULL,'5','v = 0 = 20 - 4 t, sehingga t = 5 s.',2),
(20,2,'numeric','Sepeda motor mulai dari diam, a = 2,5 m/s^2. Berapa jarak tempuhnya (m) dalam 4 s?',NULL,'20','x = 1/2 x 2,5 x 16 = 20 m.',2),
(21,2,'numeric','Buah jatuh bebas dari diam (g = 9,8 m/s^2). Berapa kecepatannya (m/s) setelah 2 s?',NULL,'19.6','v = g t = 9,8 x 2 = 19,6 m/s.',2),
(22,2,'mc','Benda yang bergerak diperlambat memiliki percepatan yang ....','[{"id":"a","text":"Searah dengan kecepatan"},{"id":"b","text":"Berlawanan arah dengan kecepatan"},{"id":"c","text":"Selalu nol"},{"id":"d","text":"Tegak lurus kecepatan"}]','b','Pada gerak diperlambat, percepatan berlawanan arah dengan kecepatan.',2),
(23,2,'numeric','Benda mulai dari diam dengan a = 3 m/s^2 menempuh 24 m. Berapa waktunya (s)?',NULL,'4','x = 1/2 a t^2, t = akar(2 x 24 / 3) = akar(16) = 4 s.',2),
(24,2,'numeric','Benda mulai dari diam dengan a = 2 m/s^2 menempuh 25 m. Berapa kecepatan akhirnya (m/s)?',NULL,'10','v^2 = 2 a x = 2 x 2 x 25 = 100, sehingga v = 10 m/s.',2),
(25,2,'mc','Gradien (kemiringan) grafik v-t pada GLBB menyatakan ....','[{"id":"a","text":"Percepatan"},{"id":"b","text":"Posisi"},{"id":"c","text":"Jarak"},{"id":"d","text":"Massa"}]','a','Gradien v-t = perubahan kecepatan per waktu = percepatan.',2),

(26,3,'mc','Pada titik tertinggi gerak parabola, komponen kecepatan vertikal bernilai ....','[{"id":"a","text":"Maksimum"},{"id":"b","text":"Nol"},{"id":"c","text":"Sama dengan v0"},{"id":"d","text":"Negatif"}]','b','Di titik tertinggi benda berhenti naik sesaat, sehingga vy = 0.',2),
(27,3,'numeric','Bola ditendang v0 = 20 m/s, sudut 30 derajat dari tanah, g = 9,8 m/s^2. Berapa tinggi maksimumnya (m)?',NULL,'5.1','v0y = 10 m/s, h = 100 / (2 x 9,8) = 5,10 m.',2),
(28,3,'numeric','Bola menggelinding mendatar dari meja setinggi 0,8 m (g = 9,8 m/s^2). Berapa waktu (s) hingga mencapai lantai?',NULL,'0.404','t = akar(2 x 0,8 / 9,8) = 0,404 s.',2),
(29,3,'mc','Pada gerak parabola, gerak arah horizontal berupa ....','[{"id":"a","text":"GLB"},{"id":"b","text":"GLBB dengan a = g"},{"id":"c","text":"Diam"},{"id":"d","text":"Gerak melingkar"}]','a','Tanpa hambatan udara, komponen horizontal kecepatan tetap (GLB).',2);

INSERT INTO quizzes (id,topic_id,title,time_limit_sec,max_attempts,pass_score,shuffle,created_by) VALUES
(1,1,'Kuis GLB',600,3,75,0,2),
(2,2,'Kuis GLBB',600,3,75,0,2),
(3,3,'Kuis Gerak Parabola',600,3,75,0,2);

INSERT INTO quiz_questions (quiz_id,question_id,sort) SELECT topic_id, id, id FROM questions;
