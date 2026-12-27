/* Threadia Scapes: "Her Roof". Original shader for Threadia Ai Studios. The Bricks at night after the rain: an ember sky,
   three depths of rooftops with lit windows, gold threads strung between them, sparks rising, a wet roof in front. */
(window.ThreadiaScapes = window.ThreadiaScapes || { scenes: {} }).scenes.loft = { frag: `
float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float roofs(float x,float d,float s,float base,float amp){float c=x*d;float i=floor(c);
  float h=base+amp*h1(i+s);float w=step(.72,h1(i*3.1+s))*step(abs(fract(c)-.5),.16)*.035;return h+w;}
vec3 row(vec3 col,vec2 uv,float d,float s,float base,float amp,vec3 wall,float lit){
  float h=roofs(uv.x,d,s,base,amp);float m=smoothstep(h+.0015,h-.0015,uv.y);
  vec2 g=vec2(uv.x*d*9.,uv.y*120.);vec2 id=floor(g);vec2 f=abs(fract(g)-.5);
  float on=step(1.-lit,h2(id+s))*step(f.x,.26)*step(f.y,.3)*step(uv.y,h-.02);
  float fl=.75+.25*sin(T*.4+h2(id)*40.);
  vec3 wc=mix(vec3(1.,.62,.24),vec3(1.,.36,.2),h2(id+7.));
  return mix(col,wall+wc*on*fl*.75,m);
}
float line(vec2 p,vec2 a,vec2 b,float sag){float u=clamp((p.x-a.x)/(b.x-a.x),0.,1.);
  float y=mix(a.y,b.y,u)-sag*4.*u*(1.-u);return abs(p.y-y)+step(p.x,a.x)+step(b.x,p.x);}
void main(){
  vec2 q=gl_FragCoord.xy/R;float ar=R.x/R.y;vec2 uv=vec2((q.x-.5)*ar,q.y);vec2 par=(M-.5)*vec2(.04,.015);float t=T;
  vec3 col=mix(vec3(.44,.13,.09),vec3(.035,.018,.04),smoothstep(.2,.82,q.y));
  float cl=fbm(vec2(uv.x*1.5+t*.012,q.y*3.2));
  col+=vec3(.42,.12,.07)*smoothstep(.45,.85,cl)*smoothstep(.95,.35,q.y)*.55;
  col=row(col,uv+par,9.,2.,.36,.16,vec3(.115,.045,.052),.16);
  col+=vec3(.5,.16,.08)*exp(-abs(q.y-.36)*9.)*.16;
  col=row(col,uv+par*2.2,6.,19.,.25,.15,vec3(.062,.026,.036),.2);
  for(int i=0;i<6;i++){float k=float(i);
    vec2 a=vec2(-ar*.62+k*.05,.42+.1*h1(k*4.)),b=vec2(ar*(.1+.09*k),.9-.07*h1(k*9.)-.08*k);
    float sw=.018*sin(t*(.5+.1*k)+k*2.);
    float d=line(uv+par*1.6,a,b,.03+sw);
    float run=smoothstep(.06,0.,abs(fract((uv.x-a.x)/(b.x-a.x)-t*.09-k*.37)-.5));
    col+=vec3(1.,.72,.32)*(.0009/(d+.0011))*(.34+1.5*run);
  }
  col=row(col,uv+par*3.6,4.,41.,.1,.13,vec3(.026,.014,.021),.13);
  float wet=smoothstep(.085,.07,q.y);
  vec3 rf=vec3(.055,.024,.03)+vec3(.55,.2,.09)*pow(fbm(vec2(uv.x*7.,q.y*70.+t*.1)),3.)*1.5;
  col=mix(col,rf,wet);
  for(int l=0;l<3;l++){float L=float(l);vec2 p=vec2(uv.x,q.y)+par*(2.+L*2.);float sc=7.+L*5.;
    p*=sc;p.y-=t*(.5+.16*L);p.x+=sin(t*.4+p.y*.8+L)*.35;vec2 id=floor(p),f=fract(p)-.5;float r=h2(id+L*13.);
    vec2 o=vec2(h2(id+3.)-.5,h2(id+8.)-.5)*.7;float e=smoothstep(.055,0.,length(f-o))*step(.72,r);
    col+=vec3(1.,.55,.2)*e*(.5+.5*sin(t*3.+r*50.))*smoothstep(.95,.1,q.y);}
  col*=1.-.5*pow(length((q-.5)*vec2(1.1,1.2)),2.2);
  col+=(h2(gl_FragCoord.xy+fract(t)*100.)-.5)*.02;
  gl_FragColor=vec4(col,1.);
}` };
