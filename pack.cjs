// Run node pack.cjs for an offline HTML file with the same fonts, artwork and music.
const fs=require('node:fs');
const read=file=>fs.readFileSync(file,'utf8');
const types={woff2:'font/woff2',svg:'image/svg+xml',webp:'image/webp',mp3:'audio/mpeg'};
const data=file=>'data:'+types[file.split('.').pop()]+';base64,'+fs.readFileSync(file).toString('base64');
const licenses=['be-vietnam-pro','mali','dancing-script'].map(f=>read('assets/'+f+'-LICENSE.txt')).join('\n');
const html=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>')
  .replace(/assets\/[\w-]+\.(?:webp|woff2|svg|mp3)/g,data)
  .replace('</head>',()=>'<!--\n'+licenses+'\n-->\n</head>');
fs.writeFileSync('Thu-gui-Thanh-Thao.html',html);
