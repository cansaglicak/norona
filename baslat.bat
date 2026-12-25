@echo off
chcp 65001 >nul
title NORONA - Yerel Sunucu
echo.
echo  NORONA - Insan Beyni Etkilesimli Atlasi baslatiliyor...
echo  Tarayici otomatik acilacaktir: http://localhost:8080
echo  Sunucuyu durdurmak icin bu pencereyi kapatabilirsiniz.
echo.
start "" "http://localhost:8080"
python -m http.server 8080
