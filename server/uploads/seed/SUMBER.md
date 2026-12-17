# Sumber aset media seed

Semua aset dibuat sendiri oleh tim (ffmpeg), bebas dipakai.

Perintah yang dipakai (jalankan di folder ini, Git Bash, ffmpeg di PATH; font Arial Windows):

```bash
F="fontfile=/Windows/Fonts/arial.ttf"
FB="fontfile=/Windows/Fonts/arialbd.ttf"
T() { echo "drawtext=$FB:text='$1':x=$2:y=$3:fontsize=$4:fontcolor=$5"; }

# --- Gambar: benda (kotak oranye) di lintasan, posisi tiap detik ---
img() { # $1 file, $2 judul, $3 subjudul, sisanya filter tambahan
  out=$1; title=$2; sub=$3; shift 3
  ffmpeg -y -loglevel error -f lavfi -i "color=c=white:s=800x360" -frames:v 1 \
    -vf "drawbox=x=40:y=250:w=720:h=4:color=0x1e3a8a:t=fill,$(T "$title" 40 20 28 0x1e3a8a),$(T "$sub" 40 60 20 0x333333),$*" "$out"
}
# GLB: jarak sama tiap detik (120 px per 5 m)
f=""; for i in 0 1 2 3 4 5; do x=$((60+i*120)); f="$f,drawbox=x=$x:y=214:w=28:h=28:color=0xea580c:t=fill,drawbox=x=$((x+13)):y=254:w=2:h=14:color=black:t=fill,$(T "t=$i s" $((x-8)) 275 20 black),$(T "x=$((i*5)) m" $((x-8)) 305 20 0x1e3a8a)"; done
img glb-lintasan.png "GLB - kecepatan tetap" "Jarak tiap detik sama (5 m), v = 5 m/s" "${f#,}"
# GLBB: jarak makin besar (x = 0,5 a t^2, a=1 -> 28 px per 1/2 m... skala 56 px = 1 m)
f=""; for i in 0 1 2 3 4 5; do x=$((60+28*i*i)); f="$f,drawbox=x=$x:y=214:w=28:h=28:color=0xea580c:t=fill,drawbox=x=$((x+13)):y=254:w=2:h=14:color=black:t=fill,$(T "$i" $((x+8)) $((275+(i%2)*30)) 20 black)"; done
img glbb-lintasan.png "GLBB - kecepatan bertambah" "Angka = detik ke-t. Jarak tiap detik makin besar" "${f#,}" 
# Parabola: 15 titik, vx tetap, vy berubah
f=""; for i in $(seq 0 14); do u=$(awk "BEGIN{print $i/14}"); x=$(awk "BEGIN{printf \"%d\",60+680*$u}"); y=$(awk "BEGIN{printf \"%d\",300-800*$u*(1-$u)}"); f="$f,drawbox=x=$x:y=$y:w=12:h=12:color=0xea580c:t=fill"; done
f="$f,drawbox=x=400:y=100:w=120:h=3:color=0x1e3a8a:t=fill,$(T "vx (tetap)" 530 92 20 0x1e3a8a),drawbox=x=66:y=140:w=3:h=150:color=0x15803d:t=fill,$(T "vy (berubah)" 76 140 20 0x15803d)"
ffmpeg -y -loglevel error -f lavfi -i "color=c=white:s=800x360" -frames:v 1 \
  -vf "drawbox=x=40:y=312:w=720:h=3:color=0x1e3a8a:t=fill,$(T "Gerak parabola" 40 20 28 0x1e3a8a),$(T "Mendatar GLB, tegak GLBB" 40 60 20 0x333333),${f#,}" parabola-lintasan.png

# --- Audio: sonifikasi 10 detik ---
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.3*sin(2*PI*440*t)*lt(mod(t,1),0.2)*sin(PI*mod(t,1)/0.2)':s=44100:d=10" -ac 1 -b:a 64k glb-nada.mp3
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.3*sin(2*PI*(300*t+40*t*t))':s=44100:d=10" -ac 1 -b:a 64k glbb-nada.mp3

# --- Video 10 detik, tanpa audio: benda = kotak oranye (overlay) ---
vid() { # $1 file, $2 ekspresi x benda, $3 judul, $4 ekspresi x_meter, $5 teks tetap
  ffmpeg -y -loglevel error -f lavfi -i "color=c=white:s=640x360:r=25:d=10" -f lavfi -i "color=c=0xea580c:s=28x28:r=25:d=10" \
    -filter_complex "[0]drawbox=x=40:y=250:w=580:h=4:color=0x1e3a8a:t=fill,$(T "$3" 30 20 26 0x1e3a8a),$(T "$5" 30 60 20 0x333333),drawtext=$F:text='t = %{eif\:t\:d} s':x=30:y=300:fontsize=24:fontcolor=black,drawtext=$F:text='x = %{eif\:$4\:d} m':x=240:y=300:fontsize=24:fontcolor=0x1e3a8a[b];[b][1]overlay=x='$2':y=214:eval=frame" \
    -c:v libx264 -pix_fmt yuv420p -crf 30 -an -movflags +faststart "$1"
}
vid glb-animasi.mp4 "40+56*t" "GLB - kecepatan tetap" "4*t" "v = 4 m/s, jarak tiap detik sama"
vid glbb-animasi.mp4 "40+5.5*t*t" "GLBB - kecepatan bertambah" "0.25*t*t" "a = 0,5 m/s^2, jarak tiap detik makin besar"
```

Aset parabola (ditambahkan kemudian, fungsi `T` dan variabel `F`, `FB` di atas dipakai juga):

```bash
# Nada: tinggi nada naik sampai t = 5 s lalu turun (mewakili kecepatan tegak)
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.3*sin(2*PI*(300*t+300*(10/PI)*(1-cos(PI*t/10))))':s=44100:d=10" -ac 1 -b:a 64k parabola-nada.mp3

# Video 10 detik: vx = 10 m/s, y = 49 t - 4,9 t^2 (puncak 122,5 m pada t = 5 s)
ffmpeg -y -loglevel error -f lavfi -i "color=c=white:s=640x360:r=25:d=10" -f lavfi -i "color=c=0xea580c:s=28x28:r=25:d=10" \
  -filter_complex "[0]drawbox=x=40:y=250:w=580:h=4:color=0x1e3a8a:t=fill,$(T "Gerak parabola" 30 20 26 0x1e3a8a),$(T "vx = 10 m/s tetap, g = 9,8 m/s^2" 30 60 20 0x333333),drawtext=$F:text='t = %{eif\:t\:d} s':x=30:y=300:fontsize=24:fontcolor=black,drawtext=$F:text='x = %{eif\:10*t\:d} m':x=240:y=300:fontsize=24:fontcolor=0x1e3a8a,drawtext=$F:text='y = %{eif\:49*t-4.9*t*t\:d} m':x=450:y=300:fontsize=24:fontcolor=0x15803d[b];[b][1]overlay=x='40+56*t':y='214-120*(49*t-4.9*t*t)/122.5':eval=frame" \
  -c:v libx264 -pix_fmt yuv420p -crf 30 -an -movflags +faststart parabola-animasi.mp4
```

Berkas WebVTT (`glb-animasi.vtt`, `glbb-animasi.vtt`, `parabola-animasi.vtt`) ditulis tangan dalam bahasa Indonesia.
