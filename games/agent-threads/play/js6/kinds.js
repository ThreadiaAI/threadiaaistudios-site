// One line per enemy. gun: shoots from range. reach, hit: melee. lunge: slides in on the blow. min: how far away the special starts.
// life: times the stage's usual health. low: a short body. whip: a long chain. lob: throws fire that lands and burns.
// shield: light blows from the front bounce off. fly: height off the floor. machine: sparks, no blood. lanes: shots fired side by side.
export const kinds={
  guard:{gun:true,speed:2.5,wind:30,close:16,reach:108,hit:8,dmg:10,v:13,cool:46,muzzle:178,top:232},
  agent:{gun:true,speed:2.9,wind:25,close:15,reach:112,hit:10,dmg:12,v:16,cool:42,muzzle:172,top:232,quiet:true},
  tux:{gun:true,speed:2.7,wind:28,close:16,reach:108,hit:10,dmg:12,v:14,cool:44,muzzle:176,top:236},
  pipe:{speed:3.1,wind:21,reach:142,hit:14,cool:30,lunge:6,min:250,rush:10,rushFor:26,top:232},
  knife:{speed:4.4,wind:14,reach:134,hit:9,cool:22,lunge:10,min:210,rush:18,rushFor:16,top:206},
  reaper:{keep:true,speed:4.7,wind:15,reach:142,hit:11,cool:20,lunge:11,min:200,rush:19,rushFor:15,top:236},
  shield:{keep:true,shield:true,speed:2.7,wind:21,reach:132,hit:13,cool:30,lunge:6,min:220,rush:13,rushFor:28,top:240},
  drone:{life:.6,gun:true,machine:true,keep:true,fly:128,speed:3.5,wind:26,close:18,reach:96,hit:7,dmg:8,v:14,cool:44,muzzle:142,top:216,quiet:true},
  hammer:{keep:true,tough:true,life:1.6,speed:2.3,wind:34,reach:182,hit:18,cool:48,lunge:5,min:270,rush:11,rushFor:30,top:258},
  chain:{keep:true,whip:true,life:1.25,speed:3.3,wind:27,reach:262,hit:13,cool:38,muzzle:158,top:240},
  bomber:{gun:true,lob:true,keep:true,life:1.2,speed:3,wind:30,close:17,reach:108,hit:8,dmg:15,cool:74,muzzle:170,top:236},
  hound:{machine:true,keep:true,low:true,life:.8,speed:5.4,wind:15,reach:150,hit:9,cool:26,lunge:10,min:190,rush:18,rushFor:16,top:136},
  boss:{gun:true,boss:true,speed:3.2,wind:31,close:17,reach:108,hit:16,dmg:20,v:17,muzzle:196,top:256},
  brick:{boss:true,keep:true,tough:true,speed:2.8,wind:24,reach:152,hit:18,cool:36,lunge:6,min:230,rush:14,rushFor:34,top:268},
  silk:{boss:true,keep:true,speed:4.6,wind:14,reach:138,hit:12,cool:26,lunge:8,min:240,dmg:11,v:16,muzzle:152,hop:15,top:212},
  vex:{boss:true,keep:true,speed:4,wind:17,reach:176,hit:15,cool:28,lunge:6,min:230,rush:23,rushFor:16,parry:true,top:244},
  echo:{gun:true,boss:true,keep:true,double:true,blink:true,speed:3.2,wind:36,close:16,reach:128,hit:13,dmg:22,v:27,cool:46,muzzle:184,top:256,quiet:true},
  hive:{gun:true,boss:true,machine:true,keep:true,tough:true,fly:92,lanes:[-54,0,54],speed:3,wind:34,close:22,reach:150,hit:16,dmg:13,v:14,cool:52,muzzle:150,min:330,rush:17,rushFor:36,top:290},
  chairman:{boss:true,keep:true,parry:true,speed:3.6,wind:17,reach:186,hit:16,cool:27,lunge:7,min:240,dmg:12,v:18,hold:26,muzzle:160,top:262}
}
