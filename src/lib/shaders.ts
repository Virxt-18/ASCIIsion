export const vertex = `
attribute vec2 p; varying vec2 uv;
void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;

export const fragment = `
precision highp float;
uniform sampler2D img,atlas; uniform vec2 grid;
uniform float n,lo,hi,con,bri,sharp,mode,inv,rev;
uniform vec3 ink,bg; varying vec2 uv;
float L(vec2 p){ return dot(texture2D(img,p).rgb,vec3(.2126,.7152,.0722)); }
float around(vec2 p,vec2 d){ return (L(p+vec2(d.x,0.))+L(p-vec2(d.x,0.))+L(p+vec2(0.,d.y))+L(p-vec2(0.,d.y)))*.25; }
void main(){
  vec2 g=uv*grid, cell=floor(g), f=fract(g), p=(cell+.5)/grid, d=1./grid;
  vec3 c=texture2D(img,p).rgb;
  float l=L(p);
  l+=sharp*(l-around(p,d));
  if(mode>1.5) l+=.6*(l-around(p,4.*d));
  l=clamp((clamp((l-lo)/max(hi-lo,.08),0.,1.)-.5)*con+.5+bri,0.,1.);
  if(inv>.5) l=1.-l;
  float h=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
  float t=rev*1.5-cell.y/grid.y*.8-h*.35;
  float i=t<.35?floor(fract(h+rev*7.)*n):floor(l*(n-1.)+.5);
  float a=texture2D(atlas,vec2((i+f.x)/n,f.y)).a;
  vec3 fg=mode>1.5?vec3(min(l*1.3+.1,1.)):mode>.5?mix(c,c/max(max(c.r,c.g),max(c.b,.08)),.5):ink;
  gl_FragColor=vec4(t<0.?bg:mix(bg,fg,a),1.);
}`;
