// Reproducible reference Monte Carlo audit for js/bio-hazard-engine.js.
// Build: g++ -O3 -std=c++17 tools/bio-hazard-rtp-audit.cpp -o /tmp/bh-audit
// Run:   /tmp/bh-audit [paid_spins=5000000] [bonus_buys=100000]
#include <array>
#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <iomanip>
#include <iostream>
#include <string>
using namespace std;

struct RNG {
  uint32_t a;
  explicit RNG(uint32_t seed):a(seed){}
  double next(){a+=0x6D2B79F5u;uint32_t t=a;t=(t^(t>>15))*(1u|a);t=(t+(t^(t>>7))*(61u|t))^(t);return double(t^(t>>14))/4294967296.0;}
};
constexpr int N=30, MAX_CASCADES=12;
constexpr double MAX_WIN=10000.0, TARGET_RTP=.965, RTP_TOLERANCE=.025;
constexpr double SCATTER=.02300914692247, WILD=.012, MULT=.001, HIGH=.135, LOW=.057798170615506;
const double weights[13]={LOW,HIGH,HIGH,HIGH,HIGH,HIGH,LOW,LOW,LOW,LOW,WILD,SCATTER,MULT};
const int PAYMAP[10]={10,0,1,2,3,4,6,7,8,9};
const double pay[11][31]={
{0,0,0,0,0,0,0,0,.14,.25,.42,.7,1.1,1.7,2.6,4,6,9,13,18,25,34,45,60,80,110,150,200,275,375,500},
{0,0,0,0,0,0,0,0,.12,.22,.36,.6,.95,1.45,2.2,3.4,5.1,7.6,11,15,21,28,37,49,65,88,120,160,220,300,400},
{0,0,0,0,0,0,0,0,.10,.19,.31,.52,.82,1.25,1.9,2.9,4.4,6.5,9.5,13,18,24,32,42,56,75,100,135,180,245,325},
{0,0,0,0,0,0,0,0,.09,.17,.28,.46,.73,1.1,1.7,2.6,3.9,5.8,8.5,12,16,22,29,38,50,67,90,120,160,215,285},
{0,0,0,0,0,0,0,0,.08,.15,.25,.41,.65,.98,1.5,2.3,3.5,5.2,7.6,10.5,14.5,19.5,26,34,45,60,80,105,140,185,245},
{0,0,0,0,0,0,0,0,.07,.13,.22,.36,.57,.86,1.3,2,3,4.5,6.6,9.2,12.5,17,22.5,29.5,39,52,69,91,120,158,210},
{0,0,0,0,0,0,0,0,.035,.06,.10,.16,.25,.38,.58,.88,1.3,1.9,2.8,3.9,5.3,7.2,9.5,12.5,16.5,22,29,38,50,66,88},
{0,0,0,0,0,0,0,0,.03,.055,.09,.145,.23,.35,.53,.8,1.2,1.75,2.55,3.55,4.85,6.55,8.7,11.5,15.2,20.2,26.5,35,46,61,81},
{0,0,0,0,0,0,0,0,.026,.048,.08,.13,.205,.31,.47,.71,1.06,1.55,2.25,3.15,4.3,5.8,7.7,10.2,13.4,17.8,23.5,31,41,54,72},
{0,0,0,0,0,0,0,0,.022,.041,.068,.11,.175,.265,.4,.6,.9,1.32,1.92,2.68,3.65,4.95,6.55,8.65,11.4,15.1,20,26.5,35,46,61},
{0,0,0,0,0,0,0,0,.018,.034,.056,.09,.145,.22,.33,.5,.75,1.1,1.6,2.25,3.05,4.15,5.5,7.25,9.55,12.7,16.8,22.2,29.2,38.5,51}
};
struct Board { array<int,N> id{}; array<int,N> val{}; };
int pickSymbol(RNG& r){double x=r.next(),s=0;for(int i=0;i<13;i++){s+=weights[i];if(x<s)return i;}return 12;}
int pickMult(RNG& r){double x=r.next()*100;int lo,hi;if(x<68){lo=2;hi=5;}else if(x<89.5){lo=8;hi=15;}else if(x<97){lo=25;hi=50;}else if(x<99.4){lo=100;hi=250;}else{lo=500;hi=1000;}return lo+int(r.next()*(hi-lo+1));}
Board makeBoard(RNG& r){Board b;for(int i=0;i<N;i++){int id=pickSymbol(r);b.id[i]=id;b.val[i]=(id==12?pickMult(r):0);}return b;}
int scatterCount(const Board& b){int n=0;for(int id:b.id)if(id==11)n++;return n;}
struct Eval{double payout=0;array<bool,N> remove{};bool hit=false;};
Eval evaluate(const Board& b,double bet,double scale){
  Eval e;array<int,10> counts{};int wilds=0;
  for(int i=0;i<N;i++){int id=b.id[i];if(id==10)wilds++;else if(id<10)counts[id]++;}
  for(int s=0;s<10;s++){int n=counts[s]+wilds;if(n<8)continue;double p=pay[PAYMAP[s]][min(n,30)]*bet*scale;if(p<=0)continue;e.payout+=p;e.hit=true;for(int i=0;i<N;i++)if(b.id[i]==s||b.id[i]==10)e.remove[i]=true;}
  return e;
}
struct Tum{double payout=0,base=0;int multiplierSum=0;bool hit=false;int scatters=0,cascades=0;};
Tum tumble(RNG& r,double bet,double scale,double cap){
  Board b=makeBoard(r);Tum out;out.scatters=scatterCount(b);double baseTotal=0;int multiplierSum=0;
  for(int c=0;c<MAX_CASCADES;c++){
    Eval e=evaluate(b,bet,scale);if(!e.hit)break;out.hit=true;out.cascades++;baseTotal+=e.payout;
    for(int i=0;i<N;i++)if(b.id[i]==12){multiplierSum+=b.val[i];e.remove[i]=true;}
    if(baseTotal*max(1,multiplierSum)>=cap)break;
    for(int i=0;i<N;i++)if(e.remove[i]){int id=pickSymbol(r);b.id[i]=id;b.val[i]=(id==12?pickMult(r):0);}
  }
  out.base=baseTotal;out.multiplierSum=multiplierSum;out.payout=min(baseTotal*max(1,multiplierSum),cap);return out;
}
struct Bonus{double payout=0;int spins=0,retriggers=0,hitSpins=0,stickyMultiplier=0;};
Bonus freeSpins(RNG& r,double bet,int count,double cap,double scale){
  Bonus b;int left=count,sticky=0;
  while(left>0){left--;b.spins++;Tum t=tumble(r,bet,scale,max(0.0,cap-b.payout));if(t.hit){b.hitSpins++;sticky+=t.multiplierSum;}b.stickyMultiplier=sticky;b.payout+=min(t.base*max(1,sticky),max(0.0,cap-b.payout));if(t.scatters>=3){left+=5;b.retriggers++;}if(b.payout>=cap){b.payout=cap;break;}}
  return b;
}
struct Paid{double base=0,scatter=0,bonus=0;bool hit=false;int scatters=0,stickyMultiplier=0;};
Paid paidSpin(RNG& r,double baseScale,double bonusScale){
  Paid p;Tum t=tumble(r,1,baseScale,MAX_WIN);p.base=t.payout;p.scatters=t.scatters;p.hit=t.hit;
  if(t.scatters>=4){p.scatter=(t.scatters==4?3:t.scatters==5?5:100);Bonus b=freeSpins(r,1,15,max(0.0,MAX_WIN-p.base-p.scatter),bonusScale);p.bonus=b.payout;p.stickyMultiplier=b.stickyMultiplier;p.hit=true;}
  return p;
}
void natural(uint64_t n,uint32_t seed,double baseScale,double bonusScale){
  RNG r(seed);long double base=0,scatter=0,bonus=0,sticky=0;uint64_t hits=0,features=0;double maxwin=0;
  for(uint64_t i=0;i<n;i++){Paid p=paidSpin(r,baseScale,bonusScale);base+=p.base;scatter+=p.scatter;bonus+=p.bonus;if(p.hit)hits++;if(p.scatters>=4){features++;sticky+=p.stickyMultiplier;}maxwin=max(maxwin,p.base+p.scatter+p.bonus);}
  long double total=base+scatter+bonus;const double rtp=double(total/n);
  cout<<setprecision(10)<<"NATURAL seed="<<seed<<" spins="<<n<<" baseRTP="<<double(base/n)<<" scatterRTP="<<double(scatter/n)<<" bonusRTP="<<double(bonus/n)<<" totalRTP="<<rtp<<" targetRTP="<<TARGET_RTP<<" hit="<<double(hits)/n<<" feature="<<double(features)/n<<" avgSticky="<<(features?double(sticky/features):0)<<" max="<<maxwin<<"\n";
  if(rtp<TARGET_RTP-RTP_TOLERANCE||rtp>TARGET_RTP+RTP_TOLERANCE){cerr<<"Natural RTP outside 96.5% target audit band: "<<rtp<<"\n";exit(EXIT_FAILURE);}
}
void buys(uint64_t n,uint32_t seed,double buyScale,double costMultiplier){
  RNG r(seed);long double ret=0,sticky=0;uint64_t spins=0,retr=0,hits=0;double mx=0;
  for(uint64_t i=0;i<n;i++){Bonus b=freeSpins(r,1,15,MAX_WIN,buyScale);ret+=b.payout;spins+=b.spins;retr+=b.retriggers;hits+=b.hitSpins;sticky+=b.stickyMultiplier;mx=max(mx,b.payout);}
  const double rtp=double(ret/(n*costMultiplier));
  cout<<setprecision(10)<<"BUY seed="<<seed<<" cost="<<costMultiplier<<"x features="<<n<<" RTP="<<rtp<<" avgFeatureReturn="<<double(ret/n)<<" avgSpins="<<double(spins)/n<<" retriggers="<<double(retr)/n<<" hitSpins="<<double(hits)/n<<" avgSticky="<<double(sticky/n)<<" max="<<mx<<"\n";
  if(rtp<TARGET_RTP-RTP_TOLERANCE||rtp>TARGET_RTP+RTP_TOLERANCE){cerr<<"Bonus-buy RTP outside 96.5% target audit band: "<<rtp<<"\n";exit(EXIT_FAILURE);}
}
int main(int argc,char**argv){uint64_t n=argc>1?stoull(argv[1]):10000000;uint64_t b=argc>2?stoull(argv[2]):200000;double base=argc>3?stod(argv[3]):5.97;double bonus=argc>4?stod(argv[4]):24.35;double buy=argc>5?stod(argv[5]):34.75;natural(n,20261220,base,bonus);natural(n,20261221,base,bonus);buys(b,20261223,buy,100);buys(b,20261224,buy,100);buys(b,20261225,buy*2.84,250);buys(b,20261226,buy*2.84,250);}
