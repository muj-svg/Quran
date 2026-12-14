class WardTap extends AudioWorkletProcessor{
 constructor(){super();this.b=new Float32Array(4096);this.n=0;this.port.onmessage=()=>{this.port.postMessage(this.b.slice(0,this.n));this.port.postMessage(null);this.n=0}}
 process(inputs){
  const x=inputs[0]?.[0]
  if(x)for(const v of x){this.b[this.n++]=v;if(this.n===this.b.length){this.port.postMessage(this.b);this.n=0}}
  return true
 }
}
registerProcessor('ward-tap',WardTap)
