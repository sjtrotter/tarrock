// Single-world reference snapshot I/O. Include after study4/model.h.
// Binary layout matches port4/weather.mjs on an IEEE-754 little-endian host.
#pragma once
#include <cstdio>
#include <cstdint>
#include <limits>
namespace gcm4_binary {
static_assert(sizeof(double)==8 && std::numeric_limits<double>::is_iec559);
static FILE *file;
static bool ok;
static int externalMode;
static void transfer(bool writing,double *x,size_t n){
    if (!ok) return;
    ok = (writing ? fwrite(x,8,n,file) : fread(x,8,n,file)) == n;
}
template<class V>
static void scalar(bool writing,V& x){
    double value=x;
    transfer(writing,&value,1);
    if(!writing && ok) x=V(value);
}
#include "layout.h"
static bool io(const char *path,double &hour,bool writing){
    const uint32_t start[4]={0x344d4347,1,T,L},counts[2]={7,33};
    if(*reinterpret_cast<const unsigned char*>(start)!='G')return false;
    file=fopen(path,writing?"wb":"rb");
    if(!file)return false;
    if(writing){
        ok=fwrite(start,4,4,file)==4 && fwrite(&hour,8,1,file)==1 && fwrite(counts,4,2,file)==2;
    }else{
        uint32_t a[4],b[2];
        ok=fread(a,4,4,file)==4 && fread(&hour,8,1,file)==1 && fread(b,4,2,file)==2;
        for(int i=0;i<4&&ok;i++)ok=start[i]==a[i];
        for(int i=0;i<2&&ok;i++)ok=counts[i]==b[i];
        if(ok)initialize(0,20170817);
    }
    externalMode=0;
    if(ok)transferState(writing);
    if(!writing && ok){
        ok=externalMode==0 && fgetc(file)==EOF && !ferror(file);
        if(ok)airGrid();  // only diagnose, never call pressureGrid on restart
    }
    return fclose(file)==0 && ok;
}
}
static bool saveWorld(const char *path,double hour){
    return gcm4_binary::io(path,hour,true);
}
static bool loadWorld(const char *path,double &hour){
    return gcm4_binary::io(path,hour,false);
}
