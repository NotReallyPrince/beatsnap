import { NextResponse } from "next/server"

// Simple in-memory usage counter
let usageCount = 0

export async function GET(request: Request) {
  return NextResponse.json({
    usage: usageCount,
    message: `${usageCount} requests made`,
  })
}

export async function POST(request: Request) {
  usageCount++
  return NextResponse.json({
    usage: usageCount,
    message: "Usage incremented",
  })
}

// Reset usage counter
export async function DELETE(request: Request) {
  usageCount = 0
  return NextResponse.json({
    usage: usageCount,
    message: "Usage counter reset",
  })
}
