import LegalLayout, { P, UL, Callout, A, Mail } from "./LegalLayout";

const PRIVACY_EMAIL = "privacy@agriva.app"; // TODO: replace with your real address
const SUPPORT_EMAIL = "support@agriva.app"; // TODO: replace with your real address

const sections = [
    {
        id: "overview",
        title: "1. Overview",
        content: (
            <>
                <P>
                    This data notice explains how Agriva (&ldquo;Agriva&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) collects, uses, shares,
                    and protects personal information when you use our farm management and financial tracking platform (the
                    &ldquo;Service&rdquo;). It should be read together with our <A to="/terms">Terms of Service</A>.
                </P>
                <Callout>
                    <strong>In short:</strong> we collect only what we need to run your farm account, we never sell your personal data, your
                    farm&rsquo;s financial records belong to you, and you can access, correct, export, or delete your information at any time.
                </Callout>
            </>
        ),
    },
    {
        id: "collect",
        title: "2. Information we collect",
        content: (
            <>
                <P><strong>Information you give us when you register or use the Service:</strong></P>
                <UL
                    items={[
                        <><strong>Account details:</strong> email address, username (optional), and password (stored only in hashed form).</>,
                        <><strong>Personal details:</strong> gender, date of birth (used to confirm you are 18 or older), and phone number.</>,
                        <><strong>Location details:</strong> country, state or province, city, street address, and postal code.</>,
                        <><strong>Farm details:</strong> farm name and your preferred currency.</>,
                        <><strong>Farm financial records:</strong> incomes, expenses, investments, transactions, templates, notes, and categories you or your team enter.</>,
                        <><strong>Team information:</strong> names, emails, and roles of the users you add to your farm workspace.</>,
                        <><strong>Communications:</strong> messages you send to our support team.</>,
                    ]}
                />
                <P><strong>Information collected automatically:</strong></P>
                <UL
                    items={[
                        "Device and browser type, operating system, language, and screen size;",
                        "IP address and approximate location derived from it;",
                        "Log data such as pages viewed, actions taken, error reports, and timestamps;",
                        "Authentication data needed to keep you signed in (see Cookies and local storage below).",
                    ]}
                />
                <P>
                    We do not knowingly collect sensitive categories such as health records, biometric data, or government identity numbers. We
                    ask you not to enter them into free-text fields.
                </P>
            </>
        ),
    },
    {
        id: "use",
        title: "3. How we use your information",
        content: (
            <>
                <P>We use personal information to:</P>
                <UL
                    items={[
                        "Create and manage your account and farm workspace, and verify that you are eligible to use the Service;",
                        "Provide core features such as recording transactions, generating reports, and showing amounts in your chosen currency;",
                        "Authenticate you, enforce role-based access, and protect accounts against fraud and abuse;",
                        "Send service messages such as security alerts, password resets, and important updates to your account or our terms;",
                        "Respond to your questions and provide customer support;",
                        "Monitor performance, fix bugs, and improve and develop features;",
                        "Comply with legal obligations and defend our legal rights.",
                    ]}
                />
                <P>
                    We only send marketing messages if you have agreed to receive them, and you can opt out at any time using the link in the
                    message or by contacting us.
                </P>
            </>
        ),
    },
    {
        id: "legal-bases",
        title: "4. Legal bases for processing",
        content: (
            <>
                <P>Where data protection law requires a legal basis, we rely on:</P>
                <UL
                    items={[
                        <><strong>Contract:</strong> to provide the Service you signed up for;</>,
                        <><strong>Consent:</strong> for optional processing such as marketing messages, which you may withdraw at any time;</>,
                        <><strong>Legitimate interests:</strong> to secure and improve the Service, prevent fraud, and communicate with you, balanced against your rights;</>,
                        <><strong>Legal obligation:</strong> where we must keep or disclose information to comply with the law.</>,
                    ]}
                />
            </>
        ),
    },
    {
        id: "sharing",
        title: "5. How we share information",
        content: (
            <>
                <P><strong>We do not sell your personal information.</strong> We share it only in these limited cases:</P>
                <UL
                    items={[
                        <><strong>Within your farm workspace:</strong> users you invite can see the farm data their role allows. The Master controls these permissions.</>,
                        <><strong>Service providers:</strong> trusted companies that help us run the Service, such as cloud hosting, databases, email delivery, and error monitoring. They may process data only on our instructions and under confidentiality obligations.</>,
                        <><strong>Legal and safety reasons:</strong> when required by law, court order, or a valid request from public authorities, or to protect the rights, property, or safety of Agriva, our users, or the public.</>,
                        <><strong>Business transfers:</strong> if Agriva is involved in a merger, acquisition, or sale of assets, your information may be transferred, and we will notify you before it becomes subject to a different data notice.</>,
                        <><strong>With your consent:</strong> in any other case where you ask or allow us to share it.</>,
                    ]}
                />
                <P>
                    Aggregated or anonymized statistics that cannot identify you or your farm may be used or shared for research and product
                    improvement.
                </P>
            </>
        ),
    },
    {
        id: "cookies",
        title: "6. Cookies and local storage",
        content: (
            <>
                <P>
                    Agriva uses your browser&rsquo;s local storage and similar technologies that are strictly necessary for the Service to work.
                    For example, we store a secure session token and basic account details (such as your username, role, farm name, and preferred
                    currency) so you stay signed in and the interface loads correctly.
                </P>
                <P>
                    You can clear this data at any time by signing out or clearing your browser data, but you will then need to sign in again.
                    If we introduce analytics or advertising cookies in the future, we will ask for your consent where the law requires it.
                </P>
            </>
        ),
    },
    {
        id: "retention",
        title: "7. Data retention",
        content: (
            <>
                <P>We keep personal information only as long as needed for the purposes in this data notice:</P>
                <UL
                    items={[
                        "Account and farm data are kept while your account is active;",
                        "After you close your account, we delete or anonymize your personal data within a reasonable period, normally within 90 days, except where we must keep certain records longer (for example, to meet legal, tax, or accounting duties or to resolve disputes);",
                        "Backups are overwritten on a regular schedule and may keep deleted data for a limited additional time;",
                        "Security and server logs are kept for a limited period, normally up to 12 months.",
                    ]}
                />
            </>
        ),
    },
    {
        id: "security",
        title: "8. Security",
        content: (
            <>
                <P>We use technical and organizational safeguards designed to protect your information, including:</P>
                <UL
                    items={[
                        "Encryption of data in transit (HTTPS/TLS);",
                        "Hashed and salted password storage;",
                        "Role-based access controls so users only see what their role permits;",
                        "Limited internal access to personal data, on a need-to-know basis;",
                        "Regular monitoring, updates, and backups.",
                    ]}
                />
                <P>
                    No online service can be 100% secure. Please choose a strong, unique password, do not share it, and contact us immediately
                    at <Mail address={SUPPORT_EMAIL} /> if you suspect unauthorized access. If a data breach affects your personal information,
                    we will notify you and the relevant authorities as required by law.
                </P>
            </>
        ),
    },
    {
        id: "transfers",
        title: "9. International data transfers",
        content: (
            <P>
                Agriva is built for farmers in many countries, and our service providers may process data in countries other than your own,
                including countries that may have different data protection rules. Where we transfer personal data internationally, we take
                steps to make sure it remains protected, such as using reputable providers, contractual safeguards, and other measures
                recognized by applicable law.
            </P>
        ),
    },
    {
        id: "rights",
        title: "10. Your rights and choices",
        content: (
            <>
                <P>Depending on where you live, you may have the right to:</P>
                <UL
                    items={[
                        <><strong>Access</strong> the personal information we hold about you;</>,
                        <><strong>Correct</strong> information that is inaccurate or incomplete;</>,
                        <><strong>Delete</strong> your information and close your account;</>,
                        <><strong>Export</strong> your data in a commonly used format (data portability);</>,
                        <><strong>Object to or restrict</strong> certain processing;</>,
                        <><strong>Withdraw consent</strong> at any time where we rely on it;</>,
                        <><strong>Complain</strong> to your local data protection authority.</>,
                    ]}
                />
                <P>
                    You can update much of your information directly in the Service. For any other request, email{" "}
                    <Mail address={PRIVACY_EMAIL} />. We may need to verify your identity first and will respond within the period required by
                    law, normally within 30 days.
                </P>
                <P>
                    Because farm data can belong to a team, requests relating to farm-wide records may need to be approved by the farm&rsquo;s
                    Master user.
                </P>
            </>
        ),
    },
    {
        id: "regional",
        title: "11. Regional information",
        content: (
            <>
                <P>
                    <strong>Cameroon and other African countries.</strong> We process personal data in line with the data protection laws that
                    apply to us, including Cameroon&rsquo;s personal data protection framework and comparable national and regional laws where
                    they apply.
                </P>
                <P>
                    <strong>European Economic Area and United Kingdom.</strong> If you are in the EEA or UK, you have the rights described
                    above under the GDPR / UK GDPR, and you may lodge a complaint with your local supervisory authority.
                </P>
                <P>
                    <strong>California and other US states.</strong> We do not sell or &ldquo;share&rdquo; personal information for
                    cross-context behavioral advertising. You may exercise your rights to know, delete, and correct by contacting us, and we
                    will not discriminate against you for doing so.
                </P>
            </>
        ),
    },
    {
        id: "children",
        title: "12. Children's data",
        content: (
            <P>
                Agriva is intended for people aged 18 and over. We do not knowingly collect personal information from anyone under 18. If you
                believe a minor has created an account, please contact <Mail address={PRIVACY_EMAIL} /> and we will delete the account and its
                data promptly.
            </P>
        ),
    },
    {
        id: "third-party",
        title: "13. Third-party links",
        content: (
            <P>
                The Service may link to external websites or services. We are not responsible for their data practices, and we encourage you
                to read their notices before sharing personal information with them.
            </P>
        ),
    },
    {
        id: "changes",
        title: "14. Changes to this notice",
        content: (
            <P>
                We may update this data notice as the Service or the law changes. When we make material changes, we will notify you by email
                or through the Service before they take effect and update the &ldquo;Last updated&rdquo; date at the top of this page.
            </P>
        ),
    },
    {
        id: "contact",
        title: "15. Contact us",
        content: (
            <>
                <P>If you have questions about this notice or how we handle your data, contact our data team:</P>
                <Callout>
                    <strong>Agriva Data Team</strong>
                    <br />
                    Email: <Mail address={PRIVACY_EMAIL} />
                    <br />
                    Support: <Mail address={SUPPORT_EMAIL} />
                    <br />
                    Location: Yaoundé, Cameroon
                </Callout>
            </>
        ),
    },
];

export default function DataNotice() {
    return (
        <LegalLayout
            icon="privacy"
            title="Data Notice"
            subtitle="How Agriva collects, uses, and protects your information, and the control you have over your farm's data."
            lastUpdated="October 20, 2026"
            effectiveDate="October 20, 2026"
            sections={sections}
        />
    );
}