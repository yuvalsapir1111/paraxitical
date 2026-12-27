#!/usr/bin/env bash
# encode.sh <frames folder> <tolls.wav> <out.mp4>: 1080p, 30 fps; opens from black, and does not close: the game goes on from its last picture
set -euo pipefail
ffmpeg -hide_banner -loglevel error -y -nostdin -framerate 30 -i "$1/%04d.jpg" -i "$2" \
 -vf 'fade=t=in:st=0:d=0.55,scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p' \
 -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
 -c:v libx264 -profile:v high -level 4.1 -threads 6 -preset slow -crf 23 -maxrate 3400k -bufsize 6000k -x264-params aq-strength=0.8 \
 -force_key_frames 2.4,5.1,6.4,8.9,10.1,13.2 -g 60 -c:a aac -b:a 128k -ar 48000 -ac 2 -movflags +faststart -metadata title='PARAXITICAL | Three Tolls' "$3"
