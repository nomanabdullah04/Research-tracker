import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { hasGoogleClientId, isDemoEnabled } from '../auth/googleAuth';
import { PrivacyConfirmModal } from '../components/PrivacyConfirmModal';

interface SignInScreenProps {
  isSigningIn: boolean;
  errorMessage: string | null;
  onGoogleSignIn: () => void;
  onEnterPreview: () => void;
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function MindMapIllustration() {
  return (
    <div className="signin-tree-wrap">
      <svg
        className="signin-mindmap-svg"
        viewBox="0 0 500 390"
        fill="none"
        role="img"
        aria-label="Steps in reading a research paper: Previewing, Annotating, Summarizing, and Comparison and contrasting"
      >
        <line
          className="tree-line tree-line--1"
          x1="250"
          y1="88"
          x2="250"
          y2="144"
          stroke="#8FABA4"
          strokeWidth="1.6"
        />
        <line
          className="tree-line tree-line--2"
          x1="250"
          y1="216"
          x2="250"
          y2="252"
          stroke="#8FABA4"
          strokeWidth="1.6"
        />
        <line
          className="tree-line tree-line--3"
          x1="82"
          y1="252"
          x2="418"
          y2="252"
          stroke="#8FABA4"
          strokeWidth="1.6"
        />
        <line
          className="tree-line tree-line--4"
          x1="82"
          y1="252"
          x2="82"
          y2="286"
          stroke="#8FABA4"
          strokeWidth="1.6"
        />
        <line
          className="tree-line tree-line--4"
          x1="250"
          y1="252"
          x2="250"
          y2="286"
          stroke="#8FABA4"
          strokeWidth="1.6"
        />
        <line
          className="tree-line tree-line--4"
          x1="418"
          y1="252"
          x2="418"
          y2="286"
          stroke="#8FABA4"
          strokeWidth="1.6"
        />

        <circle className="tree-pulse tree-pulse--main" cx="250" cy="116" r="3.5" fill="#123C3A" />
        <circle className="tree-pulse tree-pulse--left" cx="82" cy="269" r="3" fill="#8FABA4" />
        <circle className="tree-pulse tree-pulse--mid" cx="250" cy="269" r="3" fill="#8FABA4" />
        <circle className="tree-pulse tree-pulse--right" cx="418" cy="269" r="3.2" fill="#123C3A" />

        <g className="tree-node tree-node--oval">
          <ellipse cx="250" cy="52" rx="134" ry="38" fill="#123C3A" />
          <text
            x="250"
            y="49"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Source Serif 4, Hind Siliguri, Georgia, serif"
            fontSize="16"
            fontWeight="700"
          >
            Steps in reading
          </text>
          <text
            x="250"
            y="69"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Source Serif 4, Hind Siliguri, Georgia, serif"
            fontSize="16"
            fontWeight="700"
          >
            a research paper
          </text>
        </g>

        <g className="tree-node tree-node--step1">
          <rect
            className="tree-box-step1"
            x="78"
            y="144"
            width="344"
            height="72"
            rx="10"
            fill="#FFE27A"
            stroke="#D9B62E"
            strokeWidth="1.5"
          />
          <text
            x="250"
            y="175"
            textAnchor="middle"
            fill="#17231F"
            fontFamily="Source Serif 4, Hind Siliguri, Georgia, serif"
            fontSize="16"
            fontWeight="700"
          >
            1. Previewing
          </text>
          <text
            x="250"
            y="196"
            textAnchor="middle"
            fill="#566561"
            fontFamily="IBM Plex Sans, Hind Siliguri, system-ui, sans-serif"
            fontSize="12.5"
          >
            Scan title, abstract, figures &amp; headings first
          </text>
        </g>

        <g className="tree-node tree-node--step2">
          <rect
            className="tree-box-step2"
            x="10"
            y="286"
            width="144"
            height="84"
            rx="10"
            fill="#FFFFFF"
            stroke="#D5DEDB"
            strokeWidth="1.5"
          />
          <text
            x="82"
            y="320"
            textAnchor="middle"
            fill="#17231F"
            fontFamily="Source Serif 4, Hind Siliguri, Georgia, serif"
            fontSize="14.5"
            fontWeight="700"
          >
            2. Annotating
          </text>
          <text
            x="82"
            y="341"
            textAnchor="middle"
            fill="#566561"
            fontFamily="IBM Plex Sans, Hind Siliguri, system-ui, sans-serif"
            fontSize="11.5"
          >
            Highlight key ideas
          </text>
          <text
            x="82"
            y="356"
            textAnchor="middle"
            fill="#566561"
            fontFamily="IBM Plex Sans, Hind Siliguri, system-ui, sans-serif"
            fontSize="11.5"
          >
            &amp; write notes
          </text>
        </g>

        <g className="tree-node tree-node--step3">
          <rect
            className="tree-box-step3"
            x="178"
            y="286"
            width="144"
            height="84"
            rx="10"
            fill="#FFFFFF"
            stroke="#D5DEDB"
            strokeWidth="1.5"
          />
          <text
            x="250"
            y="320"
            textAnchor="middle"
            fill="#17231F"
            fontFamily="Source Serif 4, Hind Siliguri, Georgia, serif"
            fontSize="14.5"
            fontWeight="700"
          >
            3. Summarizing
          </text>
          <text
            x="250"
            y="341"
            textAnchor="middle"
            fill="#566561"
            fontFamily="IBM Plex Sans, Hind Siliguri, system-ui, sans-serif"
            fontSize="11.5"
          >
            Map methods, data
          </text>
          <text
            x="250"
            y="356"
            textAnchor="middle"
            fill="#566561"
            fontFamily="IBM Plex Sans, Hind Siliguri, system-ui, sans-serif"
            fontSize="11.5"
          >
            &amp; findings
          </text>
        </g>

        <g className="tree-node tree-node--step4">
          <rect
            className="tree-box-step4"
            x="346"
            y="286"
            width="144"
            height="84"
            rx="10"
            fill="#FFFFFF"
            stroke="#D5DEDB"
            strokeWidth="1.5"
          />
          <text
            x="418"
            y="314"
            textAnchor="middle"
            fill="#17231F"
            fontFamily="Source Serif 4, Hind Siliguri, Georgia, serif"
            fontSize="13.5"
            fontWeight="700"
          >
            4. Comparison
          </text>
          <text
            x="418"
            y="331"
            textAnchor="middle"
            fill="#17231F"
            fontFamily="Source Serif 4, Hind Siliguri, Georgia, serif"
            fontSize="13.5"
            fontWeight="700"
          >
            &amp; contrasting
          </text>
          <text
            x="418"
            y="353"
            textAnchor="middle"
            fill="#566561"
            fontFamily="IBM Plex Sans, Hind Siliguri, system-ui, sans-serif"
            fontSize="11.5"
          >
            Find the open gap
          </text>
        </g>
      </svg>
      <p className="signin-tree-credit">Based on Harvard College Library (2006)</p>
    </div>
  );
}

export function SignInScreen({
  isSigningIn,
  errorMessage,
  onGoogleSignIn,
  onEnterPreview,
}: SignInScreenProps) {
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const clientIdReady = hasGoogleClientId();
  const showPreview = isDemoEnabled();

  const handleConfirmSignIn = () => {
    setShowPrivacyModal(false);
    onGoogleSignIn();
  };

  return (
    <section className="signin-hero" aria-labelledby="signin-headline">
      <div className="signin-copy">
        <p className="signin-topic">Machine Learning, Generative AI and Data Science</p>

        <h2 id="signin-headline" className="signin-headline">
          Every paper leaves a question{' '}
          <span className="signin-highlight">open.</span>
        </h2>

        <p className="signin-lead">
          I&apos;m Abdullah Al Noman. I work in machine learning, generative AI and data science.
          This is where I read research, map each study and find the gap worth working on next.
        </p>

        {!clientIdReady && (
          <div className="alert alert--warn" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div className="alert-content">
              <strong>Google Client ID not configured yet</strong>
              Copy <code>.env.example</code> to <code>.env</code>, set{' '}
              <code>VITE_GOOGLE_CLIENT_ID</code> to your Google OAuth Web Client ID, and restart{' '}
              <code>npm run dev</code>. You can still test the interface right now with Sample
              Preview below.
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="alert alert--err" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div className="alert-content">
              <strong>Sign-in error</strong>
              {errorMessage}
            </div>
          </div>
        )}

        <div className="signin-actions">
          <button
            type="button"
            className="btn btn-primary signin-btn-google"
            onClick={() => setShowPrivacyModal(true)}
            disabled={isSigningIn || !clientIdReady}
          >
            <span className="btn-google-icon-wrap">
              <GoogleMark />
            </span>
            {isSigningIn ? 'Opening Google Sign-In…' : 'Sign in with Google'}
          </button>

          {showPreview && (
            <button
              type="button"
              className="btn btn-secondary signin-btn-sample"
              onClick={onEnterPreview}
            >
              View sample papers
            </button>
          )}
        </div>
      </div>

      <div className="signin-visual" aria-hidden="true">
        <MindMapIllustration />
      </div>

      {showPrivacyModal && (
        <PrivacyConfirmModal
          onConfirm={handleConfirmSignIn}
          onCancel={() => setShowPrivacyModal(false)}
        />
      )}
    </section>
  );
}
