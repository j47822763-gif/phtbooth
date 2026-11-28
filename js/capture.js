const $=id=>document.getElementById(id);let t,stream,photos={},frames=[],index=0,phase='ready',finalCanvas;async function init(){t=await DB.get(sessionStorage.getItem('booth-template'));if(!t){location.href='templates.html';return}frames=t.elements.filter(e=>e.type==='frame').map(e=>e.id);$('title').textContent=t.name;$('progress').textContent=`0 of ${frames.length} photos`;frames.forEach((id,i)=>{let d=document.createElement('div');d.id='shot'+id;d.className='shot';d.textContent='PHOTO '+(i+1);$('shots').append(d)});try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});$('video').srcObject=stream;$('message').textContent='Camera ready. Press Start capture.';$('start').disabled=false}catch(e){$('message').textContent='Camera permission is required. Run this site on localhost or HTTPS.'}update()}function update(){frames.forEach((id,i)=>{let n=$('shot'+id);n.classList.toggle('current',i===index);n.innerHTML=photos[id]?`<img src="${photos[id]}">`:'PHOTO '+(i+1)});let done=frames.filter(id=>photos[id]).length;$('progress').textContent=`${done} of ${frames.length} photos`;$('finish').disabled=done!==frames.length;renderPreview()}async function renderPreview(){let c=await renderLayout(t,photos,65);$('preview').innerHTML='';$('preview').append(c)}const wait=ms=>new Promise(r=>setTimeout(r,ms));async function shoot(){phase='count';$('start').disabled=true;$('review').hidden=true;for(let n=+$('seconds').value;n>0;n--){$('countdown').textContent=n;await wait(1000)}$('countdown').textContent='';let v=$('video'),c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);photos[frames[index]]=c.toDataURL('image/jpeg',.93);phase='review';$('review').hidden=false;$('reviewtext').textContent=`Photo ${index+1} captured!`;update()}$('start').onclick=shoot;$('retake').onclick=()=>{delete photos[frames[index]];$('review').hidden=true;shoot()};$('accept').onclick=()=>{if(index<frames.length-1){index++;phase='ready';$('review').hidden=true;$('start').disabled=false;$('start').textContent='Next photo →';update()}else{phase='done';$('review').hidden=true;$('start').hidden=true;update()}};$('restart').onclick=()=>{if(confirm('Clear all photos and restart?')){photos={};index=0;phase='ready';$('start').hidden=false;$('start').disabled=false;$('start').textContent='Start capture →';update()}};$('finish').onclick=async()=>{finalCanvas=await renderLayout(t,photos,300);$('export').innerHTML='';$('export').append(finalCanvas);$('modal').hidden=false};$('close').onclick=()=>$('modal').hidden=true;$('download').onclick=()=>{let a=document.createElement('a');a.download=(t.name||'CTRLZi-Photobooth').replace(/[^a-z0-9-_]/gi,'_')+'.png';a.href=finalCanvas.toDataURL('image/png');a.click()};function makePrint4x6(){
 const out=document.createElement('canvas');
 out.width=1200; out.height=1800; // 4 x 6 inches at 300 DPI
 const ctx=out.getContext('2d');
 ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,out.width,out.height);
 if(Math.abs(t.width/t.height-(2/6))<0.015){
   // Two identical 2x6 strips side-by-side on one 4x6 sheet.
   ctx.drawImage(finalCanvas,0,0,600,1800);
   ctx.drawImage(finalCanvas,600,0,600,1800);
 } else {
   // Preserve the complete design and center it on the 4x6 print sheet.
   const scale=Math.min(out.width/finalCanvas.width,out.height/finalCanvas.height);
   const w=finalCanvas.width*scale, h=finalCanvas.height*scale;
   ctx.drawImage(finalCanvas,(out.width-w)/2,(out.height-h)/2,w,h);
 }
 return out;
}
$('print').onclick=()=>{
 let printCanvas=makePrint4x6();
 let w=window.open('','_blank');
 if(!w){toast('Allow pop-ups to print');return}
 const data=printCanvas.toDataURL('image/png');
 w.document.open();
 w.document.write(`<!doctype html><html><head><title>CTRLZi 4x6 Print</title><style>
 @page{size:4in 6in;margin:0}
 html,body{margin:0;padding:0;width:4in;height:6in;overflow:hidden}
 img{display:block;width:4in;height:6in}
 </style></head><body><img id="printImage" src="${data}"><script>
 const img=document.getElementById('printImage');
 img.onload=()=>{window.focus();window.print()};
 <\/script></body></html>`);
 w.document.close();
};window.onbeforeunload=()=>stream&&stream.getTracks().forEach(x=>x.stop());init();