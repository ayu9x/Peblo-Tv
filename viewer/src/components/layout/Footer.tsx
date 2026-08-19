export default function Footer() {
  return (
    <footer className="mt-20 py-8 px-[4%] md:px-14 max-w-5xl mx-auto text-[#808080] text-sm">
      <div className="mb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex flex-col gap-3">
            <a href="#" className="hover:underline">Audio Description</a>
            <a href="#" className="hover:underline">Investor Relations</a>
            <a href="#" className="hover:underline">Legal Notices</a>
          </div>
          <div className="flex flex-col gap-3">
            <a href="#" className="hover:underline">Help Centre</a>
            <a href="#" className="hover:underline">Jobs</a>
            <a href="#" className="hover:underline">Cookie Preferences</a>
          </div>
          <div className="flex flex-col gap-3">
            <a href="#" className="hover:underline">Gift Cards</a>
            <a href="#" className="hover:underline">Terms of Use</a>
            <a href="#" className="hover:underline">Corporate Information</a>
          </div>
          <div className="flex flex-col gap-3">
            <a href="#" className="hover:underline">Media Centre</a>
            <a href="#" className="hover:underline">Privacy</a>
            <a href="#" className="hover:underline">Contact Us</a>
          </div>
        </div>
      </div>
      
      <div className="mb-4">
        <button className="border border-[#808080] px-4 py-2 hover:text-white transition-colors">
          Service Code
        </button>
      </div>
      
      <p className="text-xs">© 2026 Peblo TV — A safe streaming experience for kids</p>
    </footer>
  );
}
