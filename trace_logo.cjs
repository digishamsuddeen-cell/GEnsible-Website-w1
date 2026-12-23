const potrace=require('potrace'),sharp=require('D:/GENBLE - Website/node_modules/sharp'),fs=require('fs');
(async()=>{
 const src='D:/GENBLE - Website/brand/logo-source.png';const m=await sharp(src).metadata();console.log(m.width,m.height,m.hasAlpha);
 const k=4,out={};
 for(const [n,y0,y1] of [['symbol',0,730],['word',740,1024]]){
  const h=Math.min(y1,m.height)-y0;
  const buf=await sharp(src).flatten({background:'#fff'}).extract({left:0,top:y0,width:m.width,height:h}).resize(m.width*k).grayscale().blur(2).png().toBuffer();
  const d=await new Promise((r,j)=>potrace.trace(buf,{threshold:128,turdSize:400,optTolerance:.6,alphaMax:.9},(e,svg)=>e?j(e):r(svg.match(/ d="([^"]+)"/)[1])));
  // normalise to the ink box
  const t=d.match(/[A-Za-z]|-?\d*\.?\d+/g);let xs=[],ys=[],i=0;for(const v of t)if(!isNaN(v)){(i++%2?ys:xs).push(+v)}
  const x0=Math.min(...xs),y2=Math.min(...ys),w=Math.max(...xs)-x0,hh=Math.max(...ys)-y2,s=(n==='word'?4600:1000)/w;i=0;
  const p=t.map(v=>isNaN(v)?v:String(Math.round(((i++%2)?(+v-y2):(+v-x0))*s))).join(' ').replace(/ ([A-Za-z]) ?/g,'$1');
  out[n]={width:Math.round(w*s),height:Math.round(hh*s),d:p};console.log(n,out[n].width,out[n].height,p.length);
 }
 fs.writeFileSync('logo.json',JSON.stringify(out));
 await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4600 ${out.word.height+2400}" width="1150"><rect width="100%" height="100%" fill="#fff"/><g transform="translate(700 0) scale(3.2)"><path fill-rule="evenodd" d="${out.symbol.d}"/></g><g transform="translate(0 2350)"><path fill-rule="evenodd" d="${out.word.d}"/></g></svg>`)).png().toFile('logo.png');
})()
