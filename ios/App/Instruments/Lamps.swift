import SwiftUI

/// A dashboard lamp: dark glass when off, lit with a halo when on.
struct Lamp: View {
    var color: Color = .lampGreen
    /// 0 is off, 1 fully lit.
    var level: Double
    var size: CGFloat = 14

    var body: some View {
        Circle()
            .fill(Color(hex: 0x1D2127))
            .overlay(Circle().fill(color).opacity(level))
            .overlay(Circle().fill(RadialGradient(colors: [.white.opacity(0.15 + 0.45 * level), .clear], center: UnitPoint(x: 0.35, y: 0.3), startRadius: 0, endRadius: size * 0.55)))
            .overlay(Circle().strokeBorder(Color.white.opacity(0.12), lineWidth: 1))
            .frame(width: size, height: size)
            .shadow(color: color.opacity(level * 0.75), radius: size * 0.45)
            .accessibilityHidden(true)
    }
}

/// The three points of an exam.
struct PointLamps: View {
    let won: [Int: Bool]
    let current: Int

    var body: some View {
        HStack(spacing: 9) {
            ForEach(0..<3, id: \.self) { i in
                Lamp(color: .lampGreen, level: won[i] == true ? 1 : 0, size: 15)
                    .overlay {
                        if won[i] == false { Capsule().fill(Color.lampRed.opacity(0.8)).frame(width: 7, height: 2) }
                        if current == i && won[i] == nil { Circle().stroke(Color.panelText.opacity(0.8), lineWidth: 1.5).padding(-3) }
                    }
                    .animation(.spring(duration: 0.4), value: won[i])
            }
        }
        .accessibilityElement()
        .accessibilityLabel("\(won.values.filter { $0 }.count) sur 3 points")
        .accessibilityIdentifier("lamps")
    }
}
