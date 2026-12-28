const PrivacyPolicy = () => {
  return (
    <>

        <h2>1. Introduction</h2>
        <p>
          Welcome to Jejak Masjid. We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application and website (collectively, the "Service"). Please read this policy carefully. If you do not agree with the terms of this privacy policy, please do not access the Service.
        </p>

        <h2>2. Information We Collect</h2>
        <h3>Personal Data</h3>
        <p>
          We collect personally identifiable information ("Personal Data") that you voluntarily provide to us when registering at the Service, expressing an interest in obtaining information about us or our products and services, when participating in activities on the Service, or otherwise contacting us.
        </p>
        <p>
          The Personal Data we collect depends on the context of your interactions with us and the Service, the choices you make, and the products and features you use. The Personal Data we may collect includes:
        </p>
        <ul>
          <li>Email address and unique identifier from your third-party provider (Google or Apple) used as your account identifier.</li>
          <li>Username that you create within the app (this is separate from any profile name provided by third-party services).</li>
          <li>Profile picture, which can be sourced from your third-party provider (Google, Apple) or uploaded by you.</li>
        </ul>

        <h3>Location Data</h3>
        <p>
          While you use the app, we use your device location to show you masjids near you and prayer times for your area, and to confirm that a check-in and check-out actually took place at the masjid you selected.
        </p>
        <p>
          To answer a request for nearby masjids or prayer times, your device sends its location to our server. We use it only to answer that request and do not store it.
        </p>
        <p>
          When you check in, we store the coordinates of your check-in and check-out, the accuracy reported by your device, your IP address and your device user agent, attached to that visit record. On Android, we also store whether your phone reported a simulated (mock) location. If a check-in attempt is rejected (for example because you are too far from the masjid, the location accuracy reported by your phone is too low, you checked in too recently, or your location changed faster than anyone could travel, which can mean a falsified location), we store its coordinates, accuracy, IP address and user agent against that rejected attempt. This is what allows a visit to be verified rather than simply claimed, and it is how we detect falsified GPS locations.
        </p>
        <p>
          If you report a masjid or surau that is missing from the app, we store the location you pin for it. If you start a visit there, its check-in and check-out locations are stored in the same way.
        </p>
        <p>
          <strong>Background location.</strong> Jejak Masjid uses your location in the background only if you allow location access "Always" (iPhone) or "Allow all the time" (Android). It then uses it only for the following:
        </p>
        <ul>
          <li>
            <strong>Nearby Masjid Reminders</strong>, if you turn them on. Your phone notices when you arrive near a masjid, even when the app is closed, and reminds you to check in. As you move, it also asks our server for the masjids near you, as described above, so that the reminders and the nearest masjid shown in the app's widget stay up to date.
          </li>
          <li>
            <strong>Check-out Reminders</strong>, after you check in. Your phone notices when you leave that masjid and reminds you to check out. If "Check out automatically when I leave" is on, the app checks you out, and your location at that moment is stored with the check-out as described above.
          </li>
        </ul>
        <p>
          Background location never checks you in automatically. You can turn off Nearby Masjid Reminders, Check-out Reminders and automatic check-out at any time in the app's Settings, or change location access in your phone's settings.
        </p>
        <p>
          <strong>Motion &amp; Fitness.</strong> On iPhone, when you turn on Nearby Masjid Reminders, the app asks for Motion &amp; Fitness access. If you allow it, the app uses it to tell whether you are in a vehicle, so that you are not reminded while driving past a masjid. This motion data is used only on your phone and is not sent to us. Our crash and error reports (see below) may note that a reminder was skipped because you seemed to be driving. On Android, the app does not use activity recognition; it uses the speed reported with your location instead.
        </p>
        <p>
          We do not sell location data and we do not share it with advertisers or analytics providers. The app contains no advertising or cross-app tracking SDKs. It does include two third-party services:
        </p>
        <ul>
          <li>
            <strong>Sentry</strong>, for crash and error reports. When the app crashes or hits an error, a report is sent to Sentry with technical details such as the error, your device model, operating system and app version, and whether the app was open or in the background. Sentry also counts app sessions, so we can see how often the app crashes. The app is set up to remove location coordinates and the query part of web addresses (which can contain your location) from these reports, and it does not attach your name, email or account ID. See <a href="https://sentry.io/privacy/" target="_blank" rel="noopener">Sentry's Privacy Policy</a>.
          </li>
          <li>
            <strong>RevenueCat</strong>, to process in-app subscriptions when they are offered in the app. RevenueCat is used only when you open the subscription screen. It then receives your Jejak Masjid profile ID (a code, not your name or email), the details of your purchases from Apple or Google and basic device information, so that your subscription can be confirmed and restored. See <a href="https://www.revenuecat.com/privacy/" target="_blank" rel="noopener">RevenueCat's Privacy Policy</a>.
          </li>
        </ul>
        <p id="travel-mode">
          <strong>Travel Mode.</strong> Travel Mode is an optional feature that, when it is available in the app, can help protect your prayer streaks on days you cannot check in because you are travelling. It uses your location only while the app is open, never in the background, and it starts a trip only after you say yes.
        </p>
        <p>
          When you open the app, your device compares its location with the masjids where you usually check in. We work these out from your own check-in history and send them to your device, and the comparison happens on your device. If you seem to be far from them, the app asks whether you are travelling. To check whether there is a registered masjid or surau near you, your device may send its location to our server. We use it only to answer that check and do not store it.
        </p>
        <p>
          We record a trip only if you say yes. We then record when it started and ended, a distance range (for example "more than 300 km") and whether check-in was limited where you were, but not where you were. While the trip is on, each time you open the app your device tells us, in the same rough form, whether you are still away or back. We use this only to decide whether Travel Mode can protect a prayer streak. We also keep your answers to "Are you travelling?", under a coded ID instead of your name or email, to check how well Travel Mode works. We do not use any of this for advertising and do not share it, except with our hosting provider. You can stop Travel Mode at any time in the app's Settings.
        </p>
        <p>
          <strong>App usage.</strong> When you are signed in, we record the days you open the app, together with your device type (iOS or Android) and app version. We use this only to understand how many people use Jejak Masjid and which features they use. It is kept on our own servers under a coded ID instead of your name or email, and it never includes your location. We do not share it or use it for advertising. We delete it within 7 days after you delete your account.
        </p>
        <p>
          Location data attached to your visits is kept for as long as your account exists. Deleting your account deletes your visit records and the location data attached to them.
        </p>

        <h3>Masjid Visit History</h3>
        <p>
          We store a record of the masjids you have visited. Your visit history is private to your account by default and is not browsable by other users.
        </p>
        <p>
          There is one exception you control. If you join a Prayer Circle, your completed check-ins appear in that Circle's shared activity for its members, and a separate setting controls whether the masjid name is included or hidden. If you do not join a Circle, your history stays private.
        </p>

        <h3>Usage Data</h3>
        <p>
          When you access the Service, we may automatically collect certain information, including your IP address, browser type, operating system, access times, and the pages you have viewed directly before and after accessing the Service.
        </p>
        <p>
          Masjid pages can show a map from Google Maps. When the map loads, Google receives your IP address and may set cookies, under <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google's Privacy Policy</a>.
        </p>
        <p>
          If you support Jejak Masjid through CHIP on our website, we send your email address and contribution amount to CHIP so it can process the payment and email your receipt. You enter your full name and payment details on CHIP's page, not on ours. We do not save your name or email address on our website, but we can see them with your contribution in our CHIP account. See <a href="https://www.chip-in.asia/privacy-policy" target="_blank" rel="noopener">CHIP's Privacy Policy</a>.
        </p>
        <p>
          We do not ask for your race, ethnicity, health or financial information. Jejak Masjid does record the masjids you visit and, when you check in at prayer times, which prayers you attended and your prayer streaks. This information can reveal your religious practice. We use it only to provide these features to you, keep it private to your account as described above, and never use it for advertising.
        </p>

        <h2>3. How We Use Your Information</h2>
        <p>We use the information we collect or receive:</p>
        <ul>
          <li>To facilitate account creation and login via passwordless authentication (OTP code sent to email) or OAuth providers (Google, Apple).</li>
          <li><strong>Important:</strong> We do NOT store passwords in our database. All authentication is passwordless.</li>
          <li>To find nearby masjids and show prayer times for your area using your device location, to verify check-ins and check-outs, and, if you allow background location, to send Nearby Masjid Reminders and Check-out Reminders (see Location Data above for what is stored).</li>
          <li>To track your personal masjid visit history for your own reference.</li>
          <li>To display your username and profile picture on the leaderboard (if you choose to participate).</li>
          <li>To send you marketing and promotional communications (if you opt-in).</li>
          <li>To respond to your inquiries and offer support.</li>
          <li>To request feedback and contact you about your use of our Service.</li>
          <li>To provide, operate, and maintain our Service.</li>
          <li>To improve, personalize, and expand our Service.</li>
          <li>To understand and analyze how you use our Service.</li>
        </ul>

        <h2>4. Leaderboard and Public Display</h2>
        <p>
          Our Service includes a leaderboard feature that displays certain user information. Here's what you need to know:
        </p>
        <ul>
          <li><strong>Displayed Information:</strong> The leaderboard shows your username (created within the app, not your third-party profile name) and your profile picture.</li>
          <li><strong>Profile Picture:</strong> Your profile picture can be sourced from your third-party provider (Google, Apple) or uploaded by you.</li>
          <li><strong>Privacy Option:</strong> You can choose to anonymize your name on the leaderboard. When enabled, your name will be displayed as "Anonymous" or a placeholder instead of your username.</li>
          <li><strong>Reviews:</strong> Reviews you write in the app (your star rating and short tip) are public. They appear in the app and on the masjid's page at jejakmasjid.my, without your name.</li>
          <li><strong>What's NOT Shared:</strong> Your masjid visit history, email address, and unique identifier are NEVER displayed on the leaderboard or shared with other users.</li>
        </ul>

        <h2>5. Disclosure of Your Information</h2>
        <p>
          We do not sell, trade, rent, or otherwise transfer your Personal Data to outside parties without your consent, except as described in this Privacy Policy.
        </p>
        <p>
          <strong>Privacy Commitments:</strong>
        </p>
        <ul>
          <li>Your masjid visit history is NEVER shared with other users.</li>
          <li>The leaderboard only displays public-facing information (username, profile picture) which you can choose to anonymize.</li>
          <li>We store your location as described under Location Data, and we never sell it or use it for advertising. We share it only with service providers that process it on our behalf: our hosting provider and, when you report a missing masjid or surau, Google Maps and an AI review service, which help us check the place you reported.</li>
        </ul>
        <ul>
          <li>
            <strong>By Law or to Protect Rights:</strong> If we believe the release of information about you is necessary to respond to legal process, to investigate or remedy potential violations of our policies, or to protect the rights, property, and safety of others, we may share your information as permitted or required by any applicable law, rule, or regulation.
          </li>
          <li>
            <strong>Third-Party Service Providers:</strong> We may share your information with third parties that perform services for us or on our behalf, including payment processing, data analysis, email delivery, hosting services, customer service, and marketing assistance. We do not use third-party analytics that track your activities across websites.
          </li>
        </ul>
        <p>
          For Google OAuth verification purposes, we explicitly state that:
          <ul>
            <li>We only access your email address and basic profile information (name, profile picture) to facilitate your account creation and login experience.</li>
            <li>We do not transfer this data to any other third parties.</li>
            <li>We do not use this data for personalized advertising.</li>
            <li>We do not sell user data.</li>
            <li>We only use the data to provide the core functionality of Jejak Masjid, which is to help you track and remember your mosque visits.</li>
          </ul>
        </p>

        <h2>6. Data Security</h2>
        <p>
          We use administrative, technical, and physical security measures to help protect your Personal Data. While we have taken reasonable steps to secure the Personal Data you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable, and no method of data transmission can be guaranteed against any interception or other type of misuse.
        </p>

        <h2>7. Your Rights</h2>
        <p>
          You have the right to access, update, or delete the Personal Data we hold about you. You can do this by contacting us directly.
        </p>

        <h2>8. Changes to This Privacy Policy</h2>
        <p>
          We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date.
        </p>

        <h2>9. Contact Us</h2>
        <p>
          If you have any questions or suggestions about our Privacy Policy, please contact us at <a href="mailto:admin@jejakmasjid.my">admin@jejakmasjid.my</a>
        </p>
    </>
  );
};

export default PrivacyPolicy;
