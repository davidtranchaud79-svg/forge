
(async function(){
  if(!('BarcodeDetector' in window)){ console.log('BarcodeDetector non dispo — fallback minimal.'); }
  window.startScanner = async function(videoEl, onResult){
    try{
      const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      videoEl.srcObject = stream; await videoEl.play();
      if('BarcodeDetector' in window){
        const det = new BarcodeDetector({formats:['ean_13','qr_code','code_128']});
        const loop = async ()=>{
          if(videoEl.readyState >= 2){
            const bitmap = await createImageBitmap(videoEl);
            const codes = await det.detect(bitmap);
            if(codes.length && onResult) onResult(codes[0].rawValue);
          }
          requestAnimationFrame(loop);
        }; loop();
      } else {
        // Fallback demo: capture frame to canvas and naive scan (no real decode)
        const canvas=document.createElement('canvas'); const ctx=canvas.getContext('2d');
        const loop = ()=>{ canvas.width=videoEl.videoWidth; canvas.height=videoEl.videoHeight; ctx.drawImage(videoEl,0,0); /* TODO: integrate Quagga/Tesseract offline if needed */ requestAnimationFrame(loop); }; loop();
      }
    }catch(e){ console.warn('Scanner error', e); }
  };
})();
