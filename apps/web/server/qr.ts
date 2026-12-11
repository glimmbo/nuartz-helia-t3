import qrcode from "qrcode";

// WIP: a QR code per Agent invite
export async function generateQR(serverNodeMultiAddr: string) {
  return qrcode.toString(serverNodeMultiAddr, {
    type: "terminal",
    small: true,
  });
}
