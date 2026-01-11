const originalCanvas = document.getElementById("originalCanvas");
const targetCanvas = document.getElementById("targetCanvas");
const octx = originalCanvas.getContext("2d", { willReadFrequently: true });
const tctx = targetCanvas.getContext("2d", { willReadFrequently: true });

const fileInput = document.getElementById("fileInput");
const loadSampleBtn = document.getElementById("loadSampleBtn");

const presetSelect = document.getElementById("presetSelect");
const modeSelect = document.getElementById("modeSelect");

const strength = document.getElementById("strength");
const strengthVal = document.getElementById("strengthVal");
const preserveAlpha = document.getElementById("preserveAlpha");

const splitToggle = document.getElementById("splitToggle");
const splitContainer = document.getElementById("splitContainer");
const splitHandle = document.getElementById("splitHandle");

const thresholdWrap = document.getElementById("thresholdWrap");
const posterizeWrap = document.getElementById("posterizeWrap");
const threshold = document.getElementById("threshold");
const thresholdVal = document.getElementById("thresholdVal");
const posterize = document.getElementById("posterize");
const posterizeVal = document.getElementById("posterizeVal");

const addToPipelineBtn = document.getElementById("addToPipelineBtn");
const clearPipelineBtn = document.getElementById("clearPipelineBtn");
const pipelineList = document.getElementById("pipelineList");

const kernelSizeSelect = document.getElementById("kernelSize");
const kernelGrid = document.getElementById("kernelGrid");
const applyCustomKernelBtn = document.getElementById("applyCustomKernelBtn");
const saveCustomAsPresetBtn = document.getElementById("saveCustomAsPresetBtn");

const histOriginal = document.getElementById("histOriginal");
const histProcessed = document.getElementById("histProcessed");
const hOctx = histOriginal.getContext("2d");
const hPctx = histProcessed.getContext("2d");

const exportPngBtn = document.getElementById("exportPngBtn");
const exportJpgBtn = document.getElementById("exportJpgBtn");

let sourceImageData = null;
let processedImageData = null;
let splitRatio = 0.5;
let pipeline = [];

const PRESETS = {
  "Edge Detect (Laplacian)": { type: "convolution", size: 3, kernel: [-1,-1,-1,-1,8,-1,-1,-1,-1], normalize:false },
  "Gaussian Blur (3×3)": { type: "convolution", size: 3, kernel: [0.0625,0.125,0.0625,0.125,0.25,0.125,0.0625,0.125,0.0625], normalize:false },
  "Box Blur": { type: "convolution", size: 3, kernel: [0.111,0.111,0.111,0.111,0.111,0.111,0.111,0.111,0.111], normalize:false },
  "Sharpen": { type: "convolution", size: 3, kernel: [0,-1,0,-1,5,-1,0,-1,0], normalize:false },
  "Emboss": { type: "convolution", size: 3, kernel: [-2,-1,0,-1,1,1,0,1,2], normalize:false }
};

function fillPresets(){
  presetSelect.innerHTML="";
  Object.keys(PRESETS).forEach(n=>{
    const o=document.createElement("option");
    o.value=n;
    o.textContent=n;
    presetSelect.appendChild(o);
  });
}
fillPresets();

function clamp(v){ return Math.max(0,Math.min(255,v)); }

function applyConvolution(input,kernel,size){
  const {width,height,data}=input;
  const out=new ImageData(width,height);
  const o=out.data;
  const h=Math.floor(size/2);

  for(let y=0;y<height;y++){
    for(let x=0;x<width;x++){
      const i=(y*width+x)*4;
      if(x<h||y<h||x>=width-h||y>=height-h){
        o[i]=data[i]; o[i+1]=data[i+1]; o[i+2]=data[i+2]; o[i+3]=data[i+3];
        continue;
      }
      let r=0,g=0,b=0,k=0;
      for(let ky=-h;ky<=h;ky++){
        for(let kx=-h;kx<=h;kx++){
          const si=((y+ky)*width+(x+kx))*4;
          const w=kernel[k++];
          r+=data[si]*w;
          g+=data[si+1]*w;
          b+=data[si+2]*w;
        }
      }
      o[i]=clamp(r); o[i+1]=clamp(g); o[i+2]=clamp(b); o[i+3]=data[i+3];
    }
  }
  return out;
}

function applyPipeline(){
  let img=sourceImageData;
  for(const p of pipeline){
    if(p.type==="convolution"){
      img=applyConvolution(img,p.kernel,p.size);
    }
  }
  return img;
}

function render(){
  if(!sourceImageData) return;
  let img=pipeline.length?applyPipeline():sourceImageData;
  const s=strength.value/100;
  const out=new ImageData(img.width,img.height);
  for(let i=0;i<img.data.length;i+=4){
    out.data[i]=clamp(sourceImageData.data[i]*(1-s)+img.data[i]*s);
    out.data[i+1]=clamp(sourceImageData.data[i+1]*(1-s)+img.data[i+1]*s);
    out.data[i+2]=clamp(sourceImageData.data[i+2]*(1-s)+img.data[i+2]*s);
    out.data[i+3]=255;
  }
  processedImageData=out;
  tctx.putImageData(out,0,0);
}

fileInput.addEventListener("change",e=>{
  const f=e.target.files[0];
  const img=new Image();
  img.onload=()=>{
    originalCanvas.width=img.width;
    originalCanvas.height=img.height;
    targetCanvas.width=img.width;
    targetCanvas.height=img.height;
    octx.drawImage(img,0,0);
    sourceImageData=octx.getImageData(0,0,img.width,img.height);
    render();
  };
  img.src=URL.createObjectURL(f);
});

strength.addEventListener("input",()=>{ strengthVal.textContent=strength.value+"%"; render(); });

addToPipelineBtn.addEventListener("click",()=>{
  const p=PRESETS[presetSelect.value];
  pipeline.push(JSON.parse(JSON.stringify(p)));
  render();
});

clearPipelineBtn.addEventListener("click",()=>{
  pipeline=[];
  render();
});
