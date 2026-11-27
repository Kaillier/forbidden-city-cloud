import * as T from 'three';

// The analytic hip is sharper than a sampled triangle grid. Follow the same
// diagonal used by roof.ts so ridge ornaments stay in contact on both slopes.
export function sampledRoofHeight(roof, nx, nz) {
  const {halfWidth:w,halfDepth:d,heightAt}=roof;
  const dx=2*w/nx, dz=2*d/nz;
  const sample=(x,z)=>heightAt(T.MathUtils.clamp(x,-w,w),T.MathUtils.clamp(z,-d,d));
  return function height(x,z) {
    const gx=T.MathUtils.clamp((x+w)/dx,0,nx), gz=T.MathUtils.clamp((z+d)/dz,0,nz);
    const ix=Math.min(Math.floor(gx),nx-1), iz=Math.min(Math.floor(gz),nz-1);
    const u=gx-ix, v=gz-iz, ax=ix*dx-w, az=iz*dz-d;
    const b=sample(ax+dx,az), c=sample(ax,az+dz);
    if(u+v<=1) return (1-u-v)*sample(ax,az)+u*b+v*c;
    return (u+v-1)*sample(ax+dx,az+dz)+(1-v)*b+(1-u)*c;
  };
}

// Close the projecting edge of each main roof. The textured lip uses the
// round end-tile band from the same bracket image as the visible timber work.
export function addCornice(roof,place) {
  const {halfWidth:w,halfDepth:d,heightAt}=roof;
  const edges=[[-w,-d,w,-d],[w,-d,w,d],[w,d,-w,d],[-w,d,-w,-d]];
  for(const [x0,z0,x1,z1] of edges){
    const length=Math.hypot(x1-x0,z1-z0), steps=Math.ceil(length/2);
    const rim=[],soffit=[],uv=[],index=[];
    for(let i=0;i<=steps;i++) {
      const t=i/steps,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=heightAt(T.MathUtils.clamp(x,-w,w),T.MathUtils.clamp(z,-d,d));
      rim.push(x,y+.03,z,x,y-.23,z);
      soffit.push(x,y-.22,z,x*.89,y-.52,z*.86);
      uv.push(t*length/2.4,.99,t*length/2.4,.84);
      if(i){const a=2*i-2;index.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
    for(const [material,vertices] of [['brackets',rim],['soffit',soffit]]){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(index);g.computeVertexNormals();place(material,g);
    }
  }
}
