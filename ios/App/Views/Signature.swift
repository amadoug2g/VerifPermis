import SwiftUI

/// The maker's mark, written by itself when it comes on screen.
struct Signature: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var ink = 0.0
    @State private var flick = 0.0

    static let name = "M66 30C52 14 16 26 15 54C14 80 48 76 60 48L67 27C60 50 56 74 70 74C80 74 88 66 94 54M127 39C114 19 94 32 93 54C92 80 122 78 140 58C156 47 170 40 167 29C163 17 142 28 142 52C142 80 176 78 206 46"
    static let accent = "M168 4C176 -6 184 -16 194 -28"

    var body: some View {
        ZStack {
            SignatureShape(path: Self.name).trim(from: 0, to: ink)
                .stroke(Color.panelText, style: StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
            SignatureShape(path: Self.accent).trim(from: 0, to: flick)
                .stroke(Color.actionYellow, style: StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
                .opacity(flick > 0 ? 1 : 0)
        }
        .frame(width: 110, height: 110 * 122 / 208)
        .accessibilityElement()
        .accessibilityLabel("Signé acé")
        .onAppear {
            if reduceMotion || model.still { ink = 1; flick = 1; return }
            withAnimation(.easeInOut(duration: 2).delay(0.3)) { ink = 1 }
            withAnimation(.easeOut(duration: 0.3).delay(2.3)) { flick = 1 }
        }
    }
}

/// The few path commands the mark uses (M, L, C), in a 208 by 122 box starting at 6, -36.
struct SignatureShape: Shape {
    let path: String

    func path(in rect: CGRect) -> Path {
        let scale = rect.width / 208
        var numbers: [CGFloat] = []
        var command: Character = "M"
        var out = Path()
        var token = ""
        func point(_ i: Int) -> CGPoint { CGPoint(x: (numbers[i] - 6) * scale, y: (numbers[i + 1] + 36) * scale) }
        func take() {
            if let value = Double(token) { numbers.append(CGFloat(value)) }
            token = ""
            switch command {
            case "M" where numbers.count == 2: out.move(to: point(0)); numbers = []
            case "L" where numbers.count == 2: out.addLine(to: point(0)); numbers = []
            case "C" where numbers.count == 6: out.addCurve(to: point(4), control1: point(0), control2: point(2)); numbers = []
            default: break
            }
        }
        for c in path {
            if c.isLetter { take(); command = c; numbers = [] }
            else if c == " " { take() }
            else { token.append(c) }
        }
        take()
        return out
    }
}
