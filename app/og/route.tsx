import { ImageResponse } from "next/og";
import {readFile} from 'node:fs/promises';
import path from 'node:path';

export const runtime = "nodejs";

const size = {
  width: 1200,
  height: 630,
};

function Home({ iconUrl }: { iconUrl: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#0d0d0b",
        color: "#f0ede6",
        padding: "64px",
      }}
    >
      {/* Giant Background Letter */}
      <div
        style={{
          position: "absolute",
          right: -40,
          top: -120,
          fontSize: 520,
          lineHeight: 1,
          color: "rgba(233,180,76,0.05)",
          fontFamily: "serif",
          fontWeight: 700,
        }}
      >
        R
      </div>

      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 8,
          height: "100%",
          background: "#e9b44c",
        }}
      />

      <div
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            maxWidth: 680,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div
              style={{
                fontSize: 22,
                letterSpacing: 6,
                textTransform: "uppercase",
                color: "#e9b44c",
              }}
            >
              Ruben Caleb
            </div>

            <div
              style={{
                width: 120,
                height: 2,
                background: "#7ca982",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            <div
              style={{
                fontFamily: "serif",
                fontWeight: 400,
                fontSize: 88,
                lineHeight: 0.95,
                letterSpacing: -3,
              }}
            >
              Ruben Caleb
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                fontSize: 26,
                color: "#7a7a6a",
              }}
            >
              <span>Full-stack Software Engineer</span>
              <span>Founder &amp; CEO, Null Origin</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              alignItems: "flex-start",
              width: "100%",
            }}
          >
            <div
              style={{
                fontSize: 15,
                color: "#7a7a6a",
                fontFamily: "monospace",
                textDecoration: "underline",
                lineHeight: 1.5,
              }}
            >
              Data workflows · Document processing · Grounded AI
            </div>

            <div style={{ fontSize: 15, color: "#7a7a6a" }}>
              klab.nullorigin.tech
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 320,
          }}
        >
          <div
            style={{
              width: 350,
              height: 350,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid rgba(240,237,230,0.12)",
              borderRadius: 23
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders a local data URI outside the browser. */}
            <img
              src={iconUrl}
              width={350}
              height={350}
              alt="icon"
              style={{
                objectFit: "contain",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export async function GET() {
  const icon=await readFile(path.join(process.cwd(),'public','icon.png'));
  return new ImageResponse(<Home iconUrl={'data:image/png;base64,'+icon.toString('base64')} />, size);
}
