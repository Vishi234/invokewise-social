// Invokewise mark: box + voice waves. stroke = box colour, wave = wave colour
window.markSVG=(size,box='#fff',wave='#F97316')=>`<svg width="${size}" height="${size*0.62}" viewBox="0 0 130 80" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M40 6 L72 22 L72 58 L40 74 L8 58 L8 22 Z" stroke="${box}" stroke-width="7"/>
<path d="M8 22 L40 38 L72 22 M40 38 L40 74" stroke="${box}" stroke-width="7"/>
<path d="M88 30 Q95 40 88 50" stroke="${wave}" stroke-width="7"/>
<path d="M102 22 Q115 40 102 58" stroke="${wave}" stroke-width="7"/></svg>`;
window.wordmark=(px)=>`<span class="word" style="font-size:${px}px">invoke<b>wise</b></span>`;
