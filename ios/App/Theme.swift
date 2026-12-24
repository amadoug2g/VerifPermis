import SwiftUI

extension Color {
    init(hex: UInt32) {
        self.init(.sRGB, red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255)
    }
    static let asphalt = Color(hex: 0x0E1013)
    static let surface = Color(hex: 0x181B20)
    static let hairline = Color(hex: 0x2C3138)
    static let panelText = Color(hex: 0xF5F6F7)
    static let softText = Color(hex: 0xA9B0BA)
    static let signBlue = Color(hex: 0x1D4FD7)
    static let actionYellow = Color(hex: 0xFFD21F)
    static let bodyRed = Color(hex: 0xB3261E)
    static let lampRed = Color(hex: 0xFF453A)
    static let lampAmber = Color(hex: 0xFF9F0A)
    static let lampGreen = Color(hex: 0x30D158)
    static let lampBlue = Color(hex: 0x409CFF)
}

/// The one yellow action of a screen.
struct ActionButton: ButtonStyle {
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration c: Configuration) -> some View {
        c.label
            .font(.headline)
            .multilineTextAlignment(.center)
            .foregroundStyle(Color.asphalt)
            .padding(.horizontal, 20).padding(.vertical, 14)
            .frame(maxWidth: .infinity, minHeight: 56)
            .background {
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .fill(Color.actionYellow)
                    // One point of light on the top edge, as everywhere else.
                    .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous)
                        .strokeBorder(LinearGradient(colors: [.white.opacity(0.75), .white.opacity(0)], startPoint: .top, endPoint: .center), lineWidth: 1))
                    .shadow(color: .black.opacity(0.45), radius: c.isPressed ? 3 : 10, y: c.isPressed ? 1 : 5)
            }
            // A button stays a button: very large text would fill the screen.
            .dynamicTypeSize(...DynamicTypeSize.accessibility1)
            .scaleEffect(c.isPressed ? 0.98 : 1)
            .opacity(enabled ? 1 : 0.45)
            .animation(.spring(duration: 0.22), value: c.isPressed)
    }
}

/// Secondary actions: an outline of light, never a second yellow.
struct QuietButton: ButtonStyle {
    var wide = true
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration c: Configuration) -> some View {
        c.label
            .font(.body.weight(.medium))
            .multilineTextAlignment(.center)
            .foregroundStyle(Color.panelText)
            .padding(.horizontal, 16).padding(.vertical, 12)
            .frame(maxWidth: wide ? .infinity : nil, minHeight: 50)
            .background(Color.surface.opacity(c.isPressed ? 1 : 0.7), in: .rect(cornerRadius: 14, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(Color.hairline, lineWidth: 1))
            .opacity(enabled ? 1 : 0.4)
            .contentShape(.rect(cornerRadius: 14))
    }
}

/// Words alone, still large enough to touch.
struct BareButton: ButtonStyle {
    func makeBody(configuration c: Configuration) -> some View {
        c.label
            .foregroundStyle(Color.softText)
            .frame(minWidth: 44, minHeight: 44)
            .contentShape(.rect)
            .opacity(c.isPressed ? 0.5 : 1)
    }
}

/// Glass where iOS 26 offers it, a plain disc with a hairline before that.
private struct Chrome: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 26, *) {
            content.glassEffect(.regular.interactive(), in: .circle)
        } else {
            content.background(Color.surface, in: .circle).overlay(Circle().strokeBorder(Color.hairline))
        }
    }
}

extension View {
    func chrome() -> some View { modifier(Chrome()) }

    /// The night outside the windscreen: asphalt, with a little light falling from the top left.
    func nightBackground() -> some View {
        background {
            ZStack {
                Color.asphalt
                RadialGradient(colors: [Color(hex: 0x1E232C), Color.asphalt.opacity(0)], center: UnitPoint(x: 0.2, y: 0), startRadius: 0, endRadius: 520)
            }
            .ignoresSafeArea()
        }
    }
}

extension View {
    /// An opaque navigation bar, so that nothing shows through behind the title.
    func solidBar() -> some View {
        toolbarBackground(Color.asphalt, for: .navigationBar).toolbarBackground(.visible, for: .navigationBar)
    }
}

struct Hairline: View {
    var body: some View { Rectangle().fill(Color.hairline).frame(height: 1).accessibilityHidden(true) }
}

/// A round header button: close, back.
struct RoundButton: View {
    let symbol: String, label: String
    let action: () -> Void
    var body: some View {
        Button(action: action) {
            Image(systemName: symbol).font(.system(size: 17, weight: .semibold)).foregroundStyle(Color.panelText)
                .frame(width: 44, height: 44).contentShape(.circle)
        }
        .chrome()
        .accessibilityLabel(label)
    }
}
