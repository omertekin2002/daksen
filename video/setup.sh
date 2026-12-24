#!/bin/sh
# Downloads the photo and CV (not stored in this public repo) and prepares them. Run from this folder.
set -e
mkdir -p assets
npm install
pip install numpy scipy pillow
curl -fsSL -o assets/portrait.jpg https://static.semrush.com/blog/uploads/user/87/24/872403870031ad65848eaf6b4651bddf.jpg
curl -fsSL -o assets/cv.pdf https://cdn.ku.edu.tr/resume/daksen.pdf
pdftoppm -r 400 -f 3 -l 3 -singlefile -png assets/cv.pdf assets/cv-paper-page
pdftoppm -r 600 -f 1 -l 1 -singlefile -png assets/cv.pdf assets/cv-award-page
python3 -c "from PIL import Image; Image.open('assets/portrait.jpg').convert('RGB').save('assets/portrait_rgb.png')"
node cutout.mjs
python3 prep.py
