import SwiftUI

/// The readiness gauge: a finely graduated dial and a needle, drawn here.
struct ReadinessGauge: View {
    /// 0 to 1, where the needle points.
    let value: Double

    static let start = 150.0, sweep = 240.0

    var body: some View {
        GeometryReader { geo in
            let side = min(geo.size.width, geo.size.height / 0.8)
            ZStack {
                Canvas { context, size in draw(&context, size) }
                Needle(value: value)
                    .rotationEffect(.degrees(Self.start + Self.sweep * value))
                    .shadow(color: .black.opacity(0.6), radius: 5, x: 4, y: 6)
                hub(side)
            }
            .frame(width: side, height: side)
            .frame(width: geo.size.width, height: geo.size.height, alignment: .top)
        }
        .accessibilityHidden(true)
    }

    private func hub(_ side: CGFloat) -> some View {
        Circle()
            .fill(RadialGradient(colors: [Color(hex: 0x5B636F), Color(hex: 0x23272E), Color(hex: 0x0B0C0F)], center: UnitPoint(x: 0.32, y: 0.28), startRadius: 0, endRadius: side * 0.1))
            .overlay(Circle().strokeBorder(LinearGradient(colors: [.white.opacity(0.35), .clear], startPoint: .topLeading, endPoint: .bottomTrailing), lineWidth: 1))
            .frame(width: side * 0.14, height: side * 0.14)
            .shadow(color: .black.opacity(0.6), radius: 6, x: 3, y: 5)
    }

    private func draw(_ context: inout GraphicsContext, _ size: CGSize) {
        let c = CGPoint(x: size.width / 2, y: size.height / 2)
        let r = size.width / 2 - 2
        func point(_ degrees: Double, _ radius: CGFloat) -> CGPoint {
            let a = degrees * .pi / 180
            return CGPoint(x: c.x + radius * CGFloat(cos(a)), y: c.y + radius * CGFloat(sin(a)))
        }
        func arc(_ from: Double, _ to: Double, _ radius: CGFloat) -> Path {
            Path { $0.addArc(center: c, radius: radius, startAngle: .degrees(from), endAngle: .degrees(to), clockwise: false) }
        }
        let end = Self.start + Self.sweep

        // The dial: a shallow glass bowl.
        context.fill(Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r)),
                     with: .radialGradient(Gradient(colors: [Color(hex: 0x1B2029), Color(hex: 0x12151A), Color(hex: 0x0E1013).opacity(0)]),
                                           center: CGPoint(x: c.x - r * 0.3, y: c.y - r * 0.4), startRadius: 0, endRadius: r * 1.4))
        // Metal rim, lit from the top left.
        context.stroke(arc(Self.start - 6, end + 6, r - 1),
                       with: .linearGradient(Gradient(colors: [Color(hex: 0x8A94A3), Color(hex: 0x2C3138), Color(hex: 0x4A515C)]),
                                             startPoint: CGPoint(x: c.x - r, y: c.y - r), endPoint: CGPoint(x: c.x + r, y: c.y + r)),
                       style: StrokeStyle(lineWidth: 2, lineCap: .round))
        // Where the needle should end up.
        context.stroke(arc(Self.start + Self.sweep * 0.8, end, r - 7), with: .color(.lampGreen.opacity(0.75)), lineWidth: 3)

        // One tick every two percent.
        for i in 0...50 {
            let angle = Self.start + Self.sweep * Double(i) / 50
            let major = i % 10 == 0, middle = i % 5 == 0
            let outer = r - 12
            let length: CGFloat = major ? r * 0.12 : middle ? r * 0.09 : r * 0.055
            var tick = Path()
            tick.move(to: point(angle, outer))
            tick.addLine(to: point(angle, outer - length))
            context.stroke(tick, with: .color(major ? .panelText : .softText.opacity(middle ? 0.8 : 0.45)), style: StrokeStyle(lineWidth: major ? 2.4 : 1.1, lineCap: .round))
        }
        for i in 0...5 {
            let angle = Self.start + Self.sweep * Double(i) / 5
            let text = Text("\(i * 20)").font(.system(size: r * 0.11, weight: .semibold).monospacedDigit()).foregroundStyle(Color.softText)
            context.draw(context.resolve(text), at: point(angle, r - 12 - r * 0.23))
        }
    }
}

/// Drawn pointing right from the centre of its square, then rotated.
private struct Needle: View {
    let value: Double
    var body: some View {
        Canvas { context, size in
            let c = CGPoint(x: size.width / 2, y: size.height / 2)
            let r = size.width / 2
            // A floating pointer: it stops before the figures and starts again beyond them,
            // so it never covers one.
            func band(_ from: CGFloat, _ to: CGFloat) -> Path {
                func half(_ x: CGFloat) -> CGFloat { r * (0.03 - 0.022 * max(0, x)) }
                var path = Path()
                path.move(to: CGPoint(x: c.x + r * from, y: c.y - half(from)))
                path.addLine(to: CGPoint(x: c.x + r * to, y: c.y - half(to)))
                path.addLine(to: CGPoint(x: c.x + r * to, y: c.y + half(to)))
                path.addLine(to: CGPoint(x: c.x + r * from, y: c.y + half(from)))
                path.closeSubpath()
                return path
            }
            let red = GraphicsContext.Shading.linearGradient(Gradient(colors: [Color(hex: 0xFF6A5E), .lampRed, .bodyRed]),
                                                            startPoint: CGPoint(x: c.x, y: c.y - r * 0.03), endPoint: CGPoint(x: c.x, y: c.y + r * 0.03))
            context.fill(band(-0.18, 0.52), with: red)
            context.fill(band(0.80, 0.91), with: red)
        }
    }
}
