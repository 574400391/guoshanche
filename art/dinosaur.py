"""Blender 5.2: run with --background --factory-startup --python art/dinosaur.py."""
from math import sin,cos,pi,tau,exp
from mathutils import Vector as V
import random,bpy,bmesh
from pathlib import Path
from functools import lru_cache

root=Path(__file__).resolve().parent.parent
out=root/'tmp'
out.mkdir(exist_ok=True)
random.seed(786)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
verts,faces,colors=[],[],[]
@lru_cache(None)
def col(code):
    return V(tuple((int(code[i:i+2],16)/255)**2.2 for i in (0,2,4)))

def vertex(pt,c):
    verts.append(tuple(pt))
    colors.append((*((col(c) if isinstance(c,str) else c)),1))
    return len(verts)-1

def finish(name,x,y,smooth=True):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    att=mesh.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
    for el,c in zip(att.data,colors):el.color=c
    mesh.color_attributes.active_color_index=0
    mesh.color_attributes.render_color_index=0
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00005)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free()
    for p in mesh.polygons:p.use_smooth=smooth
    ob=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(ob)
    ob.location=(x,y,0)
    print(name,len(mesh.vertices),'verts')
    verts.clear();faces.clear();colors.clear()

def connect(a,b,closed=True):
    for j in range(len(a) if closed else len(a)-1):
        k=(j+1)%len(a)
        faces.append((a[j],a[k],b[k],b[j]))

def orb(p,size,c,n=12,m=8):
    center=V(p)
    for i in range(m+1):
        t=pi*(i/m-.5)
        ring=[]
        for j in range(n):
            a=tau*j/n
            pos=center+V((size[0]*cos(a)*cos(t),size[1]*sin(a)*cos(t),size[2]*sin(t)))
            ring.append(vertex(pos,(col(c) if isinstance(c,str) else c)*(.84+.16*sin(t))))
        if i:connect(prev,ring)
        prev=ring

def tube(path,c,n=12,steps=1,axis=(0,1,0)):
    # Catmull-Rom surface with elliptical cross sections. Sample paint in local coordinates.
    samples=[]
    for i in range(len(path)-1):
        p,q,r,s=[path[max(0,min(len(path)-1,k))] for k in (i-1,i,i+1,i+2)]
        for j in range(steps):
            t=j/steps
            samples.append([b+.5*t*((d-a)+t*(2*a-5*b+4*d-e+t*(3*b-3*d+e-a))) for a,b,d,e in zip(p,q,r,s)])
    samples.append(path[-1])
    side=V(axis)
    for i,p in enumerate(samples):
        pt=V(p[:3])
        tangent=(V(samples[min(len(samples)-1,i+1)][:3])-V(samples[max(0,i-1)][:3])).normalized()
        normal=tangent.cross(side).normalized()
        side=normal.cross(tangent).normalized()
        ring=[]
        for j in range(n):
            a=tau*j/n
            pos=pt+side*cos(a)*max(.001,p[3])+normal*sin(a)*max(.001,p[4])
            color=c(a,i/(len(samples)-1),pos) if callable(c) else c
            ring.append(vertex(pos,color))
        if i:connect(prev,ring)
        else:faces.append(tuple(reversed(ring)))
        prev=ring
    faces.append(tuple(prev))

def rod(a,b,r1,r2,c,n=8):
    v=V(b)-V(a)
    tube([(*a,r1,r1),(*b,r2,r2)],c,n,axis=(1,0,0) if abs(v.normalized().y)>.9 else (0,1,0))

def skin(base,belly,back,mark):
    def paint(a,t,p):
        u=sin(a)
        w=u+sin(t*89)*.085+cos(t*153)*.025
        c=col(base).lerp(col(belly),max(0,min(1,(-w-.32)*5)))
        c=c.lerp(col(back),max(0,min(1,(w-.33)*1.6)))
        spot=sin(t*72+u*3)
        if u>0 and spot>.12:
            c=c.lerp(col(mark),min(1,max(0,(spot-((u-.58)/.23)**2)*2)))
        return c*(.91+random.random()*.09)
    return paint

def feet(x,s,y,h,width,c):
    d=x+s*.48
    tube([(x,y,h,width*1.28,width*1.48),(x-.36,y,h*.79,width*1.32,width*1.37),
          (d-.65,y,h*.54,width,width*1.13),(d-.42,y,h*.34,width*.8,width*.9),
          (d,y,h*.13,width*.85,width),(d+.18,y,.16,width*1.07,width*1.2)],
          lambda a,t,p:col(c)*(.58+.45*sin(t*pi)),14,3)
    for j in [-1,0,1]:
        orb((d+width*1.12-abs(j)*width*.19,y+j*width*.51,.52),(width*.37,width*.31,.5),'e5c68a',8,4)

def eye(x,y,z,r):
    for s in [-1,1]:
        for dx,dy,dz,w,h,c in [(0,0,0,1.28,1.27,'144245'),(.06,.14,0,1,1,'ffd058'),(.21,.31,.01,.63,.85,'10182a'),(.45,.5,.38,.22,.22,'ffffff')]:
            orb((x+dx*r,s*(y+dy*r),z+dz*r),(r*w,.37*r,r*h),c,12,7)

# Long-necked lagoon giant, from the tail tip to the nostrils.
jade='229f83'
tube([(-33,1,6,.04,.04),(-29,1,5,.47,.56),(-24,0,5.6,.91,1.1),(-17,0,9,1.4,1.65),
      (-11,0,12,2.5,2.6),(-7,0,13,4.9,5),(-2,0,13,6.1,6.6),(4,0,13.8,5.55,6.1),
      (7,0,15.7,3.9,4.68),(9,0,20,3.03,3.12),(10.3,0,26,2.26,2.55),
      (12,0,32,1.93,2.12),(14.7,0,36,1.66,1.8),(17.4,0,37,1.54,1.56),
      (19,0,37,1.87,2.23),(21,0,36.7,1.98,2.06),(23.6,0,36.1,1.68,1.42),(24.7,0,35.9,.2,.33)],
      skin(jade,'ffe0a0','075354','ff9927'),28,6)
for s in [-1,1]:
    feet(-5.2,s,3.85*s,14.4,2.05,jade)
    feet(5.1,-s,3.15*s,14.9,1.73,jade)
    orb((23.38,1.14*s,36.91),(.33,.23,.26),'124846')
    tube([(20.4,1.8*s,36,.04,.04),(21.8,1.86*s,35.53,.085,.08),(23.45,1.54*s,35.42,.055,.07),(24.55,.52*s,35.65,.03,.03)],'143536',6,3)
    for x,z,r in [(-6,14,4.96),(-3,14.3,5.88),(-1,13.6,6.04),(2,15,5.83),(4,14,5.55)]:
        orb((x,r*s,z),(.62,.13,.42),'9bd450',8,5)
eye(20,1.84,37.3,.63)
for x,z,h in [(-12,14,.63),(-10,15,.8),(-8,17,1),(-6,18.5,1.4),(-4,19.3,1.48),(-2,19.5,1.38),(0,19.6,1.35),(2,19.65,1.28),(4,19.72,1.14),(6,20,1.12),(7,22,.85),(7.55,24,.74),(8.06,26,.59)]:
    rod((x,0,z-.28),(x-.59,0,z+h),h*.53,.057,'ff9820',9)
finish('Sauropod',0,0)

# Low-slung plate-backed browser.
tube([(-16,1,5,.09,.09),(-11,0,5,.97,.92),(-7,0,5.4,1.6,2.1),(-4,0,6.4,3.28,4.2),(0,0,6.5,3.7,4.55),
      (4,0,5.7,3.15,3.68),(7,0,4.6,1.6,1.85),(9,0,4,1.3,1.51),(11,0,3.75,1.2,1),(12,0,3.67,.25,.28)],
      skin('599d39','ffdc79','286030','c8de2e'),20,4)
for s in [-1,1]:
    feet(-3.2,s,2.31*s,7,1.17,'609a38')
    feet(4,-s,1.95*s,5.9,.94,'609a38')
    for x in [-14,-12.5]:rod((x,0,5),(x-1.4,s*2.1,6.9),.37,.015,'ffd88b')
eye(9.75,1.23,4.35,.36)
for j,(x,z,r) in enumerate([(-11,5.7,.8),(-9,6,1.4),(-7,7.1,2.5),(-5.2,9,3.6),(-3,10.2,4.3),(-.6,10.3,5.2),(1.9,10,4.6),(4.2,8.8,3.5),(6,7.6,2.6),(7.5,6,1.42)]):
    s=(-1)**j
    tube([(x,s*.33,z-.46,.38,.87),(x-.26,s*.54,z+r*.47,.33,r*.47),(x-.32,s*.75,z+r,.08,.14)],
         lambda a,t,p:col('a71929').lerp(col('ffb82a'),t),8)
finish('Stego',0,32)
# Soaring crested pterosaur.
tube([(-2,0,0,.1,.1),(0,0,0,.54,.65),(1.4,0,.45,.32,.42),(2.35,0,1,.44,.47),(4.7,0,.72,.02,.02)],'ec6a1c',10,2)
rod((2.28,0,1),(1,0,2.14),.36,.02,'da2026')
eye(2.33,.39,1.18,.14)
for s in (-1,1):
    for j,(d,front,rear,z) in enumerate([(0,.6,-1.6,.02),(1.5,1,-1,.74),(3.2,1.17,-1,.91),(5,.44,-1.36,.76),(7,-.52,-1.66,.46),(8.7,-1.98,-2,1.15)]):
        line=[vertex((front*(1-t)+rear*t,d*s,z+sin(pi*t)*.27),c) for t,c in [(0,'692324'),(.13,'f84c1b'),(.4,'ff9823'),(.76,'ffd360'),(1,'c63120')]]
        if j:connect(prev,line,False)
        prev=line
    rod((-1,0,0),(-2.6,s*.45,-.15),.17,.04,'89281d')
finish('Glider',40,0)

def leaf(base,a,l,h,w,tilt,c):
    base=V(base)
    along=V((cos(a),sin(a),0)); side=V((-sin(a),cos(a),0))
    for i in range(8):
        t=i/7
        center=base+along*t*l+V((0,0,h*t+tilt*4*t*(1-t)))
        edge=w*(.03+sin(pi*t)**.72)
        line=[]
        for q in [-1,0,1]:
            v=center+side*(edge*q)-V((0,0,abs(q)*edge*.46))
            line.append(vertex(v,col(c)*(.44+.45*t+.28*(q==0))))
        if i: connect(prev,line,False)
        prev=line

for j in range(12):
    leaf((0,0,0),j*2.4,1.1+random.random()*1.8,random.uniform(.44,2.2),random.uniform(.31,.76),.77,random.choice(['16b476','72c63a','c7de36','12864a']))
for j in range(4):
    a=j*2.4
    rod((0,0,0),(.43*cos(a),.43*sin(a),2.5),.052,.033,'68b028')
    for k in range(5):
        leaf((.43*cos(a),.43*sin(a),2.02+.14*k),a+pi*k,.47-k*.063,.54,.14,.08,'ff4220' if k<3 else 'ffb51d')
finish('Bromeliad',36,22)
tube([(0,0,-.7,.64,.64),(.44,0,2,.39,.39),(1.25,0,5,.28,.28),(1.49,0,8,.25,.25),(1.38,0,10,.29,.29)],
    lambda a,t,p:col('97602d' if sin(39*t)>0 else 'bd8243')*(.72+.21*sin(a)),8,8)
for j in range(14):
    a=j*2.4
    l=3.6 if j>9 else 5.1
    leaf((1.38,0,9.77),a,l,(j-7)*.34,.82,1.37,random.choice(['82d140','27b659','a8d531','159356']))
    for k in range(3,8):
        t=k/9
        x=1.38+cos(a)*l*t;y=sin(a)*l*t;z=9.77+t*(j-7)*.34+1.37*4*t*(1-t)
        for s in [-1,1]:
            mid=vertex((x,y,z),'82ca27')
            u=a+s*.93
            tip=vertex((x+cos(u)*1.43,y+sin(u)*1.43,z-.84),'70ba2c')
            edge=vertex((x+.7*cos(a),y+.7*sin(a),z-.1),'218242')
            faces.append((mid,tip,edge))
for j in range(4):
    orb((1.38+.4*cos(j*1.6),.4*sin(j*1.6),9.44),(.38,.38,.5),'8b4e18',7,4)
finish('Palm',25,28)
# The model sheet remains organised for manual editing, each asset has its own local origin.
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.region_3d.view_distance=84
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Lagoon.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'lagoon-raw.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True,export_materials='NONE',export_yup=True)
