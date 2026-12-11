uniform sampler2D uGarden;
uniform float uAspect, uMode, uProgress, uTime, uPress;
uniform vec2 uPointer, uDropCenter, uDropLanding;
uniform float uDropPresence;
varying vec2 vUv;

float sat(float x) { return clamp(x, 0., 1.); }
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 photo(vec2 uv, float blur) {
  vec3 c = texture2D(uGarden, clamp(uv, .001, .999), blur).rgb;
  return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1./2.4)) - .055, step(.0031308, c));
}
vec2 cover(vec2 uv) {
  float imageAspect = 1672./941.;
  return (uv-.5) * vec2(min(1., uAspect/imageAspect), min(1., imageAspect/uAspect))+.5;
}
float ridgePhase(vec2 q) {
  q.y += .12*sin(2.7*q.x+.4) + .034*sin(5.1*q.x-2.2*q.y);
  q.x += .13*q.y*q.y;
  vec2 a = (q-vec2(.32,.07))*vec2(1.04,.96);
  vec2 b = a+vec2(.43,.11);
  // The offset loop opens into arches near the base of the finger.
  float stem = smoothstep(.02,.95,-q.x);
  float arc = mix(.62*length(a) + .38*length(b),length(vec2(a.x*.70, a.y+.14*a.x)),.55*stem);
  float theta = atan(a.y,a.x);
  float fork = atan(q.y+.20,q.x+.12) - atan(q.y+.26,q.x-.13);
  return 168.*arc + theta + fork + 2.2*sin(2.*theta+.5)*smoothstep(.05,.67,length(a))
    + .9*sin(9.*q.x + 4.*q.y) + .26*sin(25.*q.y-18.*q.x);
}
vec3 fingertip(vec3 under, vec2 p, float side, vec2 cursor) {
  vec2 dir = normalize(vec2(.86,.59));
  vec2 perp = vec2(-dir.y,dir.x);
  float grip = uPress*.022 + .002*sin(uTime*.9);
  vec2 local = vec2(dot(p,dir),dot(p,perp)) * side;
  vec2 q = (local-vec2(-.67+grip,.004)) / vec2(.644,.278);
  q.y *= 1.+.09*q.x;
  float rr = dot(q,q);
  if (rr > 1.007) return under;
  float z = sqrt(max(.0002,1.-rr));
  vec2 displacement = p-cursor;
  float touch = exp(-14.*dot(displacement,displacement)) * uPress;
  q += .13*touch*vec2(dot(displacement,dir),dot(displacement,perp));
  if(side<0.)q.y=-q.y+.053*sin(q.x*3.7);
  float phase = ridgePhase(q);
  float band = cos(phase);
  float aa = 1.-smoothstep(.7,3.3,fwidth(phase));
  float slope = sin(phase)*aa;
  vec2 direction = normalize(vec2(ridgePhase(q+vec2(.0008,0.))-phase, ridgePhase(q+vec2(0.,.0008))-phase)+.0001);
  vec2 planeNormal = (dir*q.x*.62 + perp*q.y)*side;
  planeNormal += .44*slope*(dir*direction.x+perp*direction.y)*side;
  vec3 n = normalize(vec3(planeNormal,z));
  vec3 l = normalize(vec3(-.52,.67,.65));
  float diffuse = sat(dot(n,l));
  float satin = pow(sat(dot(n,normalize(l+vec3(0,0,1)))),24.);
  float grazing = pow(1.-z,2.);
  vec3 clay = mix(vec3(.22,.259,.215),vec3(.89,.862,.746),.18+.76*diffuse);
  clay += vec3(.29,.27,.225)*satin + grazing*vec3(.13,.15,.13);
  clay *= .92+.065*band*aa;
  clay += .023*grain(gl_FragCoord.xy);
  return mix(under,clay,1.-smoothstep(.993,1.004,rr));
}
vec3 impressions(vec2 p, vec2 cursor) {
  float s = smoothstep(.025,.94,uProgress);
  vec2 dir = normalize(vec2(.86,.59));
  vec3 base = mix(vec3(.062,.087,.078),vec3(.27,.30,.23),sat(.53+.42*vUv.y-.31*vUv.x));
  float opening = s*2.1;
  float slit = abs(dot(p,dir)) + .24*pow(abs(dot(p,vec2(-dir.y,dir.x))),1.7);
  float window = (1.-smoothstep(opening, opening+.067, slit)) * smoothstep(0.,.11,s);
  base = mix(base,photo(cover(vUv),0.),window);
  float pull = .98*s;
  base = fingertip(base,p+dir*pull,1.,cursor+dir*pull);
  base = fingertip(base,p-dir*pull,-1.,cursor-dir*pull);
  return mix(base,photo(cover(vUv),0.),smoothstep(.83,1.,uProgress));
}
vec3 raindrop() {
  vec2 gardenUv = cover(vUv);
  if (uProgress >= .92) return photo(gardenUv,0.);
  vec2 p = (vUv-.5)*vec2(uAspect,1.);
  float ripple = smoothstep(.435,.92,uProgress);
  vec2 framedGarden = vec2(gardenUv.x, gardenUv.y*mix(.80,1.,ripple));
  // The establishing shot is the same photograph as the garden after impact.
  vec3 landscape = photo(framedGarden, .85);
  float light = dot(landscape,vec3(.2126,.7152,.0722));
  vec3 dusk = vec3(.046,.095,.114) + light*vec3(.34,.40,.43);
  dusk += .46 * (landscape-light);
  float vignette = 1.-.28*smoothstep(.12,.74,length((vUv-.5)*vec2(1.,.94)));
  vec3 background = dusk*vignette;

  float reflectedY = uDropLanding.y - (uDropCenter.y-uDropLanding.y)*.19;
  vec2 reflection = (p - vec2(uDropCenter.x,reflectedY)) / vec2(.29,.037);
  float shimmer = .81 + .19*sin(14.*reflection.y + 4.*reflection.x + uTime*1.2);
  float reflectionAlpha = uDropPresence*exp(-dot(reflection,reflection)*1.5)*shimmer;
  background += reflectionAlpha*vec3(.047,.063,.067);
  if (uProgress <= .435) return background;

  vec2 fromImpact = p-uDropLanding;
  float distanceOnWater = length(fromImpact*vec2(1.,mix(2.65,1.,ripple)));
  float farEdge = length(vec2(uAspect*.5 + abs(uDropLanding.x), .5 + abs(uDropLanding.y)));
  float front = farEdge*1.14*pow(ripple,.88);
  float waveWidth = mix(.032,.071,ripple);
  float offsetFromWave = (distanceOnWater-front)/waveWidth;
  float activeWave = smoothstep(0.,.045,ripple)*(1.-smoothstep(.78,1.,ripple));
  float wave = exp(-offsetFromWave*offsetFromWave)*activeWave;
  vec2 warp = normalize(fromImpact + vec2(.00001))*wave*.034*(1.-.58*ripple);
  float exposed = (1.-smoothstep(front-.028,front+.11,distanceOnWater)) * smoothstep(0.,.06,ripple);
  vec3 brightGarden = photo(framedGarden+warp,0.);
  float exposureLift = .52*smoothstep(.435,.81,uProgress);
  background = mix(background, brightGarden, mix(exposureLift,1.,exposed)) + wave*vec3(.020,.031,.037);
  return mix(background,photo(gardenUv,0.),smoothstep(.83,.92,uProgress));
}
void main() {
  float scale = min(1.,uAspect/.97);
  vec2 p = (vUv-.5)*vec2(uAspect,1.)/scale;
  vec2 cursor = uPointer*.5*vec2(uAspect,1.)/scale;
  vec3 color = uMode<.5 ? impressions(p,cursor) : raindrop();
  color += (grain(gl_FragCoord.xy)-.5)*.012*(1.-uProgress);
  gl_FragColor = vec4(color,1.);
  if (uMode > .5) {
    // The same backdrop must be linear inside the transmission render target.
    gl_FragColor = linearToOutputTexel(sRGBTransferEOTF(gl_FragColor));
  }
}
