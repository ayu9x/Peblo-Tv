import { Link } from 'react-router-dom';

interface StaticPageProps {
  title: string;
  content: string;
}

export default function StaticPage({ title, content }: StaticPageProps) {
  return (
    <div className="min-h-[70vh] bg-[#0B0B0D] pt-32 pb-16 px-[4%] md:px-14">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl md:text-5xl font-bold text-white mb-8 tracking-tight">
          {title}
        </h1>
        <div className="prose prose-invert max-w-none">
          {content.split('\n\n').map((paragraph, index) => (
            <p key={index} className="text-[#A1A1AA] text-lg leading-relaxed mb-6">
              {paragraph}
            </p>
          ))}
        </div>
        <div className="mt-12 pt-8 border-t border-white/10">
          <Link to="/browse" className="text-[#e50914] hover:text-white transition-colors font-medium">
            &larr; Return to Browse
          </Link>
        </div>
      </div>
    </div>
  );
}

export const staticContent = {
  about: {
    title: "About Us",
    content: "Peblo TV is a premium streaming platform dedicated to family and children's entertainment. We believe in providing a 100% safe, educational, and fun environment for viewers of all ages.\n\nOur mission is to bring families together through high-quality original series, classic movies, and interactive learning shows. Every piece of content on Peblo TV is curated by child development experts and entertainment professionals.\n\nJoin us on our journey to make screen time, quality time."
  },
  careers: {
    title: "Careers at Peblo TV",
    content: "We are always looking for passionate creators, engineers, and dreamers to join our team.\n\nAt Peblo TV, you'll work on cutting-edge streaming technology and help shape the future of family entertainment. We offer competitive benefits, remote-friendly work environments, and the opportunity to make a positive impact on millions of children worldwide.\n\nCurrently, we have no open positions. Please check back later!"
  },
  contact: {
    title: "Contact Us",
    content: "Need to get in touch with the Peblo TV team?\n\nFor press inquiries, please email press@peblotv.example.com.\n\nFor partnerships and content submissions, please reach out to creators@peblotv.example.com.\n\nFor technical support, please visit our Help Center or email support@peblotv.example.com."
  },
  help: {
    title: "Help Center",
    content: "Welcome to the Peblo TV Help Center.\n\nIf you are having trouble playing a video, please ensure you have a stable internet connection and try refreshing the page. If the issue persists, clear your browser cache.\n\nTo manage your subscription or update payment details, please visit the Profile section (coming soon).\n\nIf you need further assistance, our support team is available 24/7 at support@peblotv.example.com."
  },
  terms: {
    title: "Terms of Service",
    content: "By using Peblo TV, you agree to these Terms of Service.\n\nPeblo TV grants you a limited, non-exclusive, non-transferable license to access our streaming content for personal, non-commercial use. You may not download, distribute, or modify any content without explicit permission.\n\nWe reserve the right to terminate accounts that violate these terms or engage in fraudulent activity."
  },
  privacy: {
    title: "Privacy Policy",
    content: "Your privacy is incredibly important to us, especially because we serve families and children.\n\nPeblo TV complies with COPPA (Children's Online Privacy Protection Act) and all relevant global data protection regulations. We do not sell your personal data to third parties. We only collect essential information required to provide you with a seamless streaming experience.\n\nFor more details on how we handle data, or to request data deletion, please contact privacy@peblotv.example.com."
  }
};
