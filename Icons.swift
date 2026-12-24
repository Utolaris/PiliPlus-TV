import AppKit

let art = NSImage(contentsOfFile:"icon.png")!
let sky = NSColor(srgbRed: 246/255, green: 246/255, blue: 246/255, alpha: 1)
let ink = NSColor(srgbRed: 10/255, green: 41/255, blue: 85/255, alpha: 1)

func render(_ name:String, _ w:Int, _ h:Int, _ size:CGFloat, round:Bool = false) throws {
    let pixels = NSBitmapImageRep(bitmapDataPlanes:nil, pixelsWide:w, pixelsHigh:h,
        bitsPerSample:8, samplesPerPixel:4, hasAlpha:true, isPlanar:false,
        colorSpaceName:.deviceRGB, bytesPerRow:0, bitsPerPixel:0)!
    NSGraphicsContext.saveGraphicsState()
    let context = NSGraphicsContext(bitmapImageRep:pixels)!
    NSGraphicsContext.current = context
    context.imageInterpolation = .high
    let canvas = NSRect(x:0,y:0,width:w,height:h)
    if round { NSBezierPath(ovalIn:canvas).addClip() }
    sky.setFill()
    canvas.fill()
    let banner = w != h
    let rect = NSRect(x:banner ? 22 : canvas.midX-size/2, y:canvas.midY-size/2, width:size,height:size)
    art.draw(in:rect)
    if banner {
        let title = NSAttributedString(string:"哔哩哔哩", attributes:[
            .font:NSFont(name:"PingFangSC-Semibold",size:76)!,
            .foregroundColor:ink, .kern:1.0])
        title.draw(at:NSPoint(x:461-title.size().width/2,y:canvas.midY-title.size().height/2))
    }
    context.flushGraphics()
    NSGraphicsContext.restoreGraphicsState()
    try pixels.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:name+".png"))
}
let res = "work/res/mipmap-nodpi/"
try render(res+"ic_launcher",512,512,462)
try render(res+"ic_launcher_round",512,512,410,round:true)
try render(res+"ic_launcher_tv",640,360,280)
try render("work/res/drawable-nodpi/pili_foreground",432,432,248)
