import { QRCodeSVG } from "qrcode.react";
import { Avatar } from "./ui";

// Hostel ID card. "Print" shows only the card (see .print-area in the CSS).
export default function IdCard({ student }) {
  if (!student) return null;
  const room = student.room;
  return (
    <div>
      <div className="idcard print-area">
        <div className="idcard-top">
          <span className="brand-mark sm">H</span>
          <div><strong>Hostel Resident Card</strong><span>Valid for {new Date().getFullYear()}–{String(new Date().getFullYear() + 1).slice(2)}</span></div>
        </div>
        <div className="idcard-body">
          <Avatar user={student} size={84} />
          <div className="idcard-info">
            <h3>{student.name}</h3>
            <p>{student.course || "Student"}{student.year ? ` · Year ${student.year}` : ""}</p>
            <dl>
              <dt>ID</dt><dd>{student.studentId}</dd>
              <dt>Room</dt><dd>{room ? `${room.roomNumber} · Block ${room.block}` : "Not allocated"}</dd>
              {student.bloodGroup && (<><dt>Blood</dt><dd>{student.bloodGroup}</dd></>)}
            </dl>
          </div>
          <QRCodeSVG value={`HMS|${student.studentId}|${student.email}`} size={72} bgColor="#ffffff" fgColor="#0b3d36" />
        </div>
      </div>
      <button className="btn light small no-print" style={{ marginTop: 10 }} onClick={() => window.print()}>Print card</button>
    </div>
  );
}
