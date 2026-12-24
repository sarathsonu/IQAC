import dsuLogo from '../assets/dsu-logo.png';
import campusIllustration from '../assets/campus-illustration.png';

export default function AuthBrandPanel() {
  return (
    <section className="bg-[#142b4a] text-white flex flex-col justify-between p-8 lg:p-10 min-h-[420px] lg:min-h-screen">
      {/* Top University Brand */}
      <div className="flex items-center">
        <img
          src={dsuLogo}
          alt="Dayananda Sagar University"
          className="h-[46px] w-auto object-contain"
        />
      </div>

      {/* Center Hero */}
      <div className="my-10 max-w-[576px] space-y-6">
        <div className="space-y-3">
          <h1 className="text-[30px] lg:text-[34px] font-bold leading-[1.2] tracking-[-0.75px] text-white">
            School of Design &amp; Digital Trans-Media
          </h1>
          <h2 className="text-[20px] lg:text-[22px] font-semibold leading-[1.3] text-[#c8bfff]">
            IQAC Audit Management Portal
          </h2>
          <p className="text-[15px] leading-[22px] text-[#d5e3ff]">
            Centralised Audit &amp; Accreditation Management System for faculty task
            allocation, NAAC Criterion I–VII evidence collection, and real-time
            institutional compliance tracking.
          </p>
        </div>

        <div className="rounded-[12px] border border-white/15 bg-white overflow-hidden shadow-lg">
          <div className="h-[220px] sm:h-[256px] w-full overflow-hidden">
            <img
              src={campusIllustration}
              alt="University academic campus and digital audit illustration"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="border-t border-white/15 pt-4 flex items-center justify-between text-[12px] text-[#d5e3ff]">
        <span>Internal Quality Assurance Cell (IQAC)</span>
        <span className="font-mono-code font-medium">SDDT</span>
      </div>
    </section>
  );
}
