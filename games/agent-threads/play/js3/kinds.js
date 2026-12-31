// One line per enemy. gun: shoots from range. reach, hit: melee. lunge: slides in on the blow. min: how far away the special starts.
export const kinds={
  guard:{gun:true,speed:2.1,wind:34,close:19,reach:108,hit:8,dmg:10,v:13,cool:68,muzzle:178,top:232},
  agent:{gun:true,speed:2.5,wind:28,close:17,reach:112,hit:10,dmg:12,v:16,cool:60,muzzle:172,top:232,quiet:true},
  tux:{gun:true,speed:2.3,wind:32,close:18,reach:108,hit:10,dmg:12,v:14,cool:62,muzzle:176,top:236},
  pipe:{speed:2.6,wind:23,reach:142,hit:15,cool:44,lunge:5,min:250,rush:9,rushFor:26,top:232},
  knife:{speed:3.8,wind:15,reach:134,hit:10,cool:34,lunge:9,min:210,rush:17,rushFor:16,top:206},
  boss:{gun:true,boss:true,speed:2.9,wind:34,close:19,reach:108,hit:17,dmg:22,v:17,muzzle:196,top:256},
  brick:{boss:true,keep:true,tough:true,speed:2.4,wind:26,reach:152,hit:20,cool:50,lunge:5,min:230,rush:13,rushFor:34,top:268},
  silk:{boss:true,keep:true,speed:4.2,wind:15,reach:138,hit:13,cool:34,lunge:8,min:240,dmg:11,v:15,muzzle:152,hop:15,top:212},
  vex:{boss:true,keep:true,speed:3.6,wind:18,reach:176,hit:16,cool:36,lunge:6,min:230,rush:23,rushFor:16,parry:true,top:244}
}
