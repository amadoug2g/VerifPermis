// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "TroisPointsCore",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [.library(name: "TroisPointsCore", targets: ["TroisPointsCore"])],
    targets: [
        .target(name: "TroisPointsCore"),
        .testTarget(name: "TroisPointsCoreTests", dependencies: ["TroisPointsCore"]),
    ]
)
