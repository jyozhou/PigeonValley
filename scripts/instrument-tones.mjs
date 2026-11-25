// Each tap needs its identifying transient before the next gesture. The same resonator
// receives a stronger excitation for the upper charge registers in sounds.mjs.
const sin = Math.sin, exp = Math.exp
function air(t) {
  return sin(7971*t)*sin(12313*t)+.48*sin(16331*t)*sin(8917*t)
}

export const fieldVoices = {
  bow: { midi:64,reply:5,length:.225,attack:.018,decay:1.35,gain:.18,
    tone(p,t,d){
      const q=p+.36*sin(32*t)*(1-exp(-15*t))
      return .76*sin(q)+.37*sin(2*q)+.29*sin(3*q)+(.12+.12*d)*sin(5*q)+.07*air(t)*exp(-17*t)
    } },
  plectrum: { midi:72,reply:-5,length:.178,attack:.0025,decay:2.4,gain:.19,
    tone(p,t,d){
      const paired=.46*sin(p*1.0046)*(1-exp(-170*t))+.5*sin(p)
      return paired+(.28+.1*d)*sin(2.009*p)*exp(-17*t)+.27*sin(3.008*p)*exp(-26*t)+.1*air(t)*exp(-155*t)
    } },
  tine: { midi:76,reply:-7,length:.20,attack:.003,decay:2.3,gain:.23,
    tone:(p,t,d)=>.86*sin(p)+(.48+.07*d)*sin(p*2.98)*exp(-29*t)+.28*sin(p*5.18)*exp(-59*t) },
  goblet: { midi:81,reply:-4,length:.265,attack:.031,decay:1.20,gain:.205,
    tone:(p,t)=>.81*sin(p+.105*sin(32*t))*(.92+.08*sin(48*t))+.27*sin(p*2.714)*exp(-6*t)+.09*sin(p*4.18)*exp(-24*t) },
  seeds: { midi:68,reply:5,length:.15,attack:.002,decay:1.5,gain:.30,
    tone(p,t,d){
      const shake=exp(-32*t)+.72*exp(-Math.abs(t-.047)*62)+.32*exp(-Math.abs(t-.089)*72)
      return (.49*air(t)+.15*sin(3.63*p+1.4*sin(4.1*p)))*shake+.28*sin(p*1.49)*exp(-29*t)+(.15+.05*d)*sin(p)
    } },
  claves: { midi:75,reply:-7,length:.107,attack:.0018,decay:3.55,gain:.23,
    tone:(p,t,d)=>.83*sin(p*1.014)+(.44+.16*d)*sin(p*2.71)*exp(-52*t)+.29*sin(p*4.19)*exp(-67*t) },
  bellows: { midi:68,reply:4,length:.18,attack:.0125,decay:1.45,gain:.18,
    tone(p,t,d){
      const q=p-.18*(1-exp(-65*t))
      return .57*sin(q)+.32*sin(q*1.007)+.27*sin(2*q)+(.32+.08*d)*sin(3*q)+.13*sin(5*q)+.065*sin(7*q)
    } },
  syrinx: { midi:77,reply:-5,length:.183,attack:.021,decay:1.75,gain:.22,
    tone:(p,t,d)=>.86*sin(p-.53*(1-exp(-55*t)))+.18*sin(2*p)*exp(-15*t)+(.18+.1*d)*air(t)*exp(-19*t) },
  bronze: { midi:54,reply:7,length:.26,attack:.004,decay:2.15,gain:.20,
    tone:(p,t,d)=>.68*sin(p)+(.45+.13*d)*sin(1.424*p+.45*exp(-45*t))+.31*sin(2.38*p)*exp(-12*t)+.17*sin(4.07*p)*exp(-26*t) },
  vessel: { midi:69,reply:3,length:.174,attack:.012,decay:1.75,gain:.255,
    tone:(p,t)=>.86*sin(p-.9*(1-exp(-48*t)))+.085*sin(2.002*p)+.07*air(t)*exp(-15*t) },
  udu: { midi:50,reply:7,length:.207,attack:.002,decay:2.72,gain:.245,
    tone:(p,t,d)=>.93*sin(p+1.65*(1-exp(-43*t)))+.48*sin(2.36*p)*exp(-37*t)+(.19+.09*d)*air(t)*exp(-82*t) },
}
