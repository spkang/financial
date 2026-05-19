import Foundation
import PDFKit

struct ExtractedPage: Codable {
    let page: Int
    let text: String
}

struct ExtractionResult: Codable {
    let source: String
    let pageCount: Int
    let pages: [ExtractedPage]
}

let args = CommandLine.arguments.dropFirst()

guard let pdfPath = args.first else {
    fputs("Usage: swift scripts/pdf_extract.swift <pdf-path>\n", stderr)
    exit(2)
}

let url = URL(fileURLWithPath: pdfPath)

guard let document = PDFDocument(url: url) else {
    fputs("Unable to open PDF: \(pdfPath)\n", stderr)
    exit(1)
}

var pages: [ExtractedPage] = []
for index in 0..<document.pageCount {
    let text = document.page(at: index)?.string ?? ""
    pages.append(ExtractedPage(page: index + 1, text: text))
}

let result = ExtractionResult(source: pdfPath, pageCount: document.pageCount, pages: pages)
let encoder = JSONEncoder()
encoder.outputFormatting = [.prettyPrinted, .sortedKeys]

do {
    let data = try encoder.encode(result)
    FileHandle.standardOutput.write(data)
} catch {
    fputs("Unable to encode extraction result: \(error)\n", stderr)
    exit(1)
}
