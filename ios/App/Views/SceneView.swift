import SwiftUI
import TroisPointsCore

/// One of the drawings of the car, with its parts as touch targets and a spotlight for the answer.
struct SceneView: View {
    let parts: [ScenePart]
    let scene: String
    /// Parts to light up. Everything else dims.
    var lit: [ScenePart] = []
    /// A part that was touched by mistake.
    var wrong: ScenePart?
    var still = false
    var touch: ((String) -> Void)?

    @State private var spot = 0.0

    var body: some View {
        // The drawing and its shade dissolve into the night at the edges: no rectangle.
        picture
            .aspectRatio(4 / 5, contentMode: .fit)
            .overlay {
                if !lit.isEmpty { GeometryReader { geo in shade(geo.size) } }
            }
            .mask { EdgeFade() }
            .overlay {
                GeometryReader { geo in
                    ZStack(alignment: .topLeading) {
                        if !lit.isEmpty { outline(geo.size) }
                        if let wrong {
                            ForEach(Array(wrong.zones.enumerated()), id: \.offset) { _, zone in
                                let r = rect(zone, geo.size)
                                RoundedRectangle(cornerRadius: radius(wrong, r), style: .continuous)
                                    .stroke(Color.panelText, style: StrokeStyle(lineWidth: 2, dash: [6, 5]))
                                    .shadow(color: .black, radius: 3)
                                    .frame(width: r.width, height: r.height)
                                    .offset(x: r.minX, y: r.minY)
                                    .allowsHitTesting(false)
                            }
                        }
                        if let touch {
                            ForEach(parts) { part in
                                ForEach(Array(part.zones.enumerated()), id: \.offset) { i, zone in
                                    target(part, rect(zone, geo.size), mirrored: i > 0, touch: touch)
                                }
                            }
                        }
                    }
                }
            }
            .accessibilityElement(children: .contain)
            .onAppear { light() }
            .onChange(of: lit) { light() }
    }

    @ViewBuilder private var picture: some View {
        if let image = SceneImages.image(scene) {
            Image(uiImage: image)
                .resizable()
                .interpolation(.high)
                .accessibilityHidden(true)
        } else {
            placeholder
        }
    }

    /// Only while a drawing is missing: the zones on a neutral ground.
    private var placeholder: some View {
        Color.surface.overlay {
            #if DEBUG
            GeometryReader { geo in
                ZStack(alignment: .topLeading) {
                    ForEach(parts) { part in
                        ForEach(Array(part.zones.enumerated()), id: \.offset) { _, zone in
                            let r = rect(zone, geo.size)
                            RoundedRectangle(cornerRadius: radius(part, r))
                                .strokeBorder(Color.softText.opacity(0.5))
                                .frame(width: r.width, height: r.height)
                                .offset(x: r.minX, y: r.minY)
                        }
                    }
                }
            }
            #else
            Text("Dessin indisponible").foregroundStyle(Color.softText)
            #endif
        }
        .accessibilityHidden(true)
    }

    private func holes(_ size: CGSize) -> [Hole] {
        lit.flatMap { part in
            part.zones.map { zone in
                let r = rect(zone, size)
                return Hole(rect: r, radius: radius(part, r))
            }
        }
    }

    /// Everything but the answer falls to 45 % of its light: the car stays readable.
    private func shade(_ size: CGSize) -> some View {
        SpotlightShape(holes: holes(size), progress: spot)
            .fill(Color.black.opacity(0.55 * spot), style: FillStyle(eoFill: true))
            .allowsHitTesting(false)
    }

    private func outline(_ size: CGSize) -> some View {
        SpotlightShape(holes: holes(size), progress: spot, outlineOnly: true)
            .stroke(Color.panelText.opacity(0.9 * spot), lineWidth: 2)
            .shadow(color: .white.opacity(0.55 * spot), radius: 8)
            .allowsHitTesting(false)
    }

    private func target(_ part: ScenePart, _ r: CGRect, mirrored: Bool, touch: @escaping (String) -> Void) -> some View {
        Button { touch(part.id) } label: {
            Color.clear.contentShape(RoundedRectangle(cornerRadius: radius(part, r), style: .continuous))
        }
        .buttonStyle(.plain)
        .frame(width: r.width, height: r.height)
        .offset(x: r.minX, y: r.minY)
        .accessibilityLabel(part.look)
        .accessibilityIdentifier(mirrored ? "mirror-\(part.id)" : "part-\(part.id)")
        .accessibilityHidden(mirrored)
    }

    private func light() {
        guard !lit.isEmpty else { spot = 0; return }
        if still { spot = 1; return }
        spot = 0
        withAnimation(.spring(duration: 0.65, bounce: 0.05)) { spot = 1 }
    }

    private func rect(_ z: Zone, _ size: CGSize) -> CGRect {
        CGRect(x: z.x * size.width, y: z.y * size.height, width: z.width * size.width, height: z.height * size.height)
    }

    private func radius(_ part: ScenePart, _ r: CGRect) -> CGFloat { part.corner * min(r.width, r.height) / 2 }
}

/// Opaque in the middle, fading over the last few percent of each side.
private struct EdgeFade: View {
    private func gradient(_ inset: Double, _ start: UnitPoint, _ end: UnitPoint) -> LinearGradient {
        LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: .black, location: inset),
                               .init(color: .black, location: 1 - inset), .init(color: .clear, location: 1)],
                       startPoint: start, endPoint: end)
    }
    var body: some View {
        gradient(0.07, .leading, .trailing).mask { gradient(0.07, .top, .bottom) }
    }
}

struct Hole: Equatable, Sendable {
    var rect: CGRect
    var radius: CGFloat
}

/// The whole drawing minus the parts. The holes close in on them as `progress` goes from 0 to 1.
struct SpotlightShape: Shape {
    var holes: [Hole]
    var progress: Double
    var outlineOnly = false

    var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }

    func path(in bounds: CGRect) -> Path {
        var path = Path()
        if !outlineOnly { path.addRect(bounds) }
        for hole in holes {
            let grow = (1 - progress) * max(bounds.width, bounds.height) * 0.5
            let r = hole.rect.insetBy(dx: -grow, dy: -grow)
            let radius = min(hole.radius + grow, min(r.width, r.height) / 2)
            path.addRoundedRect(in: r, cornerSize: CGSize(width: radius, height: radius), style: .continuous)
        }
        return path
    }
}

@MainActor
enum SceneImages {
    private static var cache: [String: UIImage] = [:]

    static func image(_ scene: String) -> UIImage? {
        if let cached = cache[scene] { return cached }
        guard let url = Bundle.main.url(forResource: scene, withExtension: "png", subdirectory: "scenes"),
              let image = UIImage(contentsOfFile: url.path) else { return nil }
        cache[scene] = image
        return image
    }
}
