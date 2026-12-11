import "server-only";
import QRCode from "qrcode";

/** SVG markup of a QR code (for flyers, table cards and the kitchen tablet setup). */
export function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
}
