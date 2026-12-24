import UIKit

@MainActor
enum Haptics {
    static var on = true
    private static let notch = UIImpactFeedbackGenerator(style: .rigid)
    private static let knock = UIImpactFeedbackGenerator(style: .heavy)
    private static let soft = UIImpactFeedbackGenerator(style: .soft)

    /// One click per digit of the counter.
    static func tick() { if on { notch.impactOccurred(intensity: 0.7) } }
    /// The right part.
    static func hit() { if on { knock.impactOccurred() } }
    static func miss() { if on { soft.impactOccurred() } }
}
