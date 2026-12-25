# Regenerate derived raster artwork from the preserved source hero on Windows.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
public static class DiceArtwork {
  static Color C(int r,int g,int b) { return Color.FromArgb(r,g,b); }
  static PointF P(float x,float y) { return new PointF(x,y); }
  static void Face(Graphics g, PointF[] p, Color a, Color b) {
    using(var brush=new LinearGradientBrush(p[0],p[2],a,b))
    using(var pen=new Pen(C(115,79,36),1.7f)) {
      pen.LineJoin=LineJoin.Round; g.FillPolygon(brush,p); g.DrawPolygon(pen,p);
    }
  }
  static void Pips(Graphics g, PointF origin, PointF dx, PointF dy, int n) {
    var old=g.Transform;
    using(var m=new Matrix(dx.X/100,dx.Y/100,dy.X/100,dy.Y/100,origin.X,origin.Y)) {
      g.Transform=m; g.MultiplyTransform(old, MatrixOrder.Append);
      int[,] positions={{50,50},{25,25},{75,75},{75,25},{25,75},{25,50},{75,50}};
      int[][] indexes={new int[0],new[]{0},new[]{1,2},new[]{1,0,2},new[]{1,3,4,2},new[]{1,3,0,4,2},new[]{1,3,5,6,4,2}};
      foreach(int i in indexes[n]) {
        float x=positions[i,0],y=positions[i,1];
        using(var path=new GraphicsPath()) {
          path.AddEllipse(x-10,y-10,20,20);
          using(var fill=new PathGradientBrush(path)) {
            fill.CenterColor=C(255,210,105); fill.SurroundColors=new[]{C(120,65,15)};
            g.FillPath(fill,path);
          }
          using(var rim=new Pen(C(241,179,72),1.3f)) g.DrawPath(rim,path);
        }
      }
    }
    g.Transform=old; old.Dispose();
  }
  static void Sprite(string dir,int n) {
    using(var source=new Bitmap(Path.Combine(dir,"dice-table-hero-v2.png")))
    using(var big=new Bitmap(440,440,PixelFormat.Format32bppArgb))
    using(var g=Graphics.FromImage(big)) {
      g.SmoothingMode=SmoothingMode.AntiAlias; g.ScaleTransform(2,2); g.TranslateTransform(-684,-367);
      using(var outline=new GraphicsPath()) {
        outline.AddBezier(794,379,816,376,852,402,873,416);
        outline.AddBezier(873,416,886,427,888,444,887,465);
        outline.AddBezier(887,465,886,496,883,522,866,540);
        outline.AddBezier(866,540,849,558,818,572,799,572);
        outline.AddBezier(799,572,776,570,739,547,720,529);
        outline.AddBezier(720,529,705,514,700,493,700,468);
        outline.AddBezier(700,468,699,441,704,421,721,409);
        outline.AddBezier(721,409,742,395,774,382,794,379);outline.CloseFigure();
        g.SetClip(outline);g.DrawImageUnscaled(source,0,0);g.ResetClip();
      }
      using(var face=new GraphicsPath()) {
        face.AddBezier(799,381,817,379,855,402,874,416);
        face.AddBezier(874,416,861,429,836,447,820,451);
        face.AddBezier(820,451,794,452,745,433,715,415);
        face.AddBezier(715,415,731,400,773,382,799,381);face.CloseFigure();        using(var fill=new LinearGradientBrush(new PointF(777,387),new PointF(819,445),C(31,25,22),C(8,7,8))) g.FillPath(fill,face);
        using(var pen=new Pen(C(122,80,38),1.2f)) g.DrawPath(pen,face);
      }
      Pips(g,P(799,386),P(70,30),P(-80,31),n);
      using(var small=new Bitmap(220,220,PixelFormat.Format32bppArgb)) {
        using(var sg=Graphics.FromImage(small)) {sg.InterpolationMode=InterpolationMode.HighQualityBicubic;sg.DrawImage(big,0,0,220,220);}
        small.Save(Path.Combine(dir,"die-"+n+".png"),ImageFormat.Png);
      }
    }
  }
  static double Mask(int x,int y,double cx,double cy,double rx,double ry) {
    double d=Math.Sqrt(Math.Pow((x-cx)/rx,2)+Math.Pow((y-cy)/ry,2));
    return Math.Max(0,Math.Min(1,(1.12-d)/0.14));
  }
  static void Jpeg(Bitmap bitmap,string path) {
    var codec=Array.Find(ImageCodecInfo.GetImageEncoders(), c=>c.MimeType=="image/jpeg");
    using(var parameters=new EncoderParameters(1)) {
      parameters.Param[0]=new EncoderParameter(System.Drawing.Imaging.Encoder.Quality,90L);
      bitmap.Save(path,codec,parameters);
    }
  }
  public static void Run(string dir) {
    using(var source=new Bitmap(Path.Combine(dir,"dice-table-hero-v2.png")))
    using(var output=new Bitmap(source)) {
      for(int y=350;y<660;y++) for(int x=650;x<1160;x++) {
        double a=Math.Max(Mask(x,y,793,480,110,111),Mask(x,y,1018,510,120,130));
        if(a<=0) continue;
        int lx=665+(x%16),rx=1140+(x%16);
        int ly=Math.Max(0,Math.Min(940,y+(int)(.00026*(Math.Pow(lx-915,2)-Math.Pow(x-915,2)))));
        int ry=Math.Max(0,Math.Min(940,y+(int)(.00026*(Math.Pow(rx-915,2)-Math.Pow(x-915,2)))));
        Color l=source.GetPixel(lx,ly),r=source.GetPixel(rx,ry);
        double f=Math.Max(0,Math.Min(1,(x-680)/460.0));
        Color upper=C((int)(l.R*(1-f)+r.R*f),(int)(l.G*(1-f)+r.G*f),(int)(l.B*(1-f)+r.B*f));
        int t=((x-650)%140+140)%140, sx=600+(t<=70?t:140-t);
        Color lower=source.GetPixel(sx,y);
        double blend=Math.Max(0,Math.Min(1,(y-435)/50.0));
        blend=blend*blend*(3-2*blend);
        Color src=C((int)(upper.R*(1-blend)+lower.R*blend),(int)(upper.G*(1-blend)+lower.G*blend),(int)(upper.B*(1-blend)+lower.B*blend));        Color dst=source.GetPixel(x,y);
        output.SetPixel(x,y,C((int)(dst.R*(1-a)+src.R*a),(int)(dst.G*(1-a)+src.G*a),(int)(dst.B*(1-a)+src.B*a)));
      }      for(int y=747;y<850;y++) for(int x=680;x<1140;x++) {
        double a=Mask(x,y,910,792,215,48);
        if(a<=0) continue;
        int t=((x-680)%360+360)%360, sx=350+(t<=180?t:360-t);
        Color src=source.GetPixel(sx,y), dst=source.GetPixel(x,y);
        output.SetPixel(x,y,C((int)(dst.R*(1-a)+src.R*a),(int)(dst.G*(1-a)+src.G*a),(int)(dst.B*(1-a)+src.B*a)));
      }
      Jpeg(output,Path.Combine(dir,"dice-table-felt.jpg"));
      Jpeg(source,Path.Combine(dir,"dice-cover.jpg"));
      using(var chip=new Bitmap(200,200,PixelFormat.Format32bppArgb))
      using(var cg=Graphics.FromImage(chip)) {
        cg.SmoothingMode=SmoothingMode.AntiAlias;cg.InterpolationMode=InterpolationMode.HighQualityBicubic;
        using(var rim=new LinearGradientBrush(new PointF(15,10),new PointF(180,195),C(245,192,95),C(89,49,14))) cg.FillEllipse(rim,3,3,194,194);
        using(var dark=new SolidBrush(C(28,12,17))) cg.FillEllipse(dark,9,9,182,182);
        using(var clip=new GraphicsPath()) {
          clip.AddEllipse(28,28,144,144);cg.SetClip(clip);
          cg.DrawImage(source,new Rectangle(28,28,144,144),new Rectangle(12,486,152,28),GraphicsUnit.Pixel);cg.ResetClip();
        }
        using(var gold=new Pen(C(226,164,67),3)) {
          cg.DrawEllipse(gold,23,23,154,154);
          for(int i=0;i<12;i++) cg.DrawArc(gold,12,12,176,176,i*30,11);
        }
        using(var font=new Font("Georgia",27,FontStyle.Bold,GraphicsUnit.Pixel))
        using(var brush=new SolidBrush(C(255,211,126))) {
          var sf=new StringFormat();sf.Alignment=StringAlignment.Center;sf.LineAlignment=StringAlignment.Center;
          cg.DrawString("MJJ",font,brush,new RectangleF(28,28,144,144),sf);sf.Dispose();
        }
        chip.Save(Path.Combine(dir,"dice-chip.png"),ImageFormat.Png);
      }    }
    for(int i=1;i<=6;i++) Sprite(dir,i);
  }
}
'@
[DiceArtwork]::Run((Resolve-Path (Join-Path $PSScriptRoot '../assets/games/dice')).Path)
