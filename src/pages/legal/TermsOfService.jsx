import LegalLayout, { P, UL, Callout, A, Mail } from "./LegalLayout";

const CONTACT_EMAIL = "support@agriva.app"; // TODO: replace with your real address
const LEGAL_EMAIL = "legal@agriva.app";     // TODO: replace with your real address

const sections = [
    {
        id: "acceptance",
        title: "1. Acceptance of these Terms",
        content: (
            <>
                <P>
                    Welcome to Agriva. These Terms of Service (the &ldquo;Terms&rdquo;) form a binding agreement between you and Agriva
                    (&ldquo;Agriva&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) and govern your access to and use of the Agriva web
                    application, related websites, and services (together, the &ldquo;Service&rdquo;).
                </P>
                <P>
                    By creating an account, ticking the agreement box on the registration form, or using the Service, you confirm that you have
                    read, understood, and agree to be bound by these Terms and by our <A to="/privacy">Privacy Policy</A>. If you do not agree,
                    please do not use the Service.
                </P>
                <P>
                    If you register on behalf of a farm, cooperative, or other business, you confirm that you have the authority to bind that
                    business to these Terms.
                </P>
            </>
        ),
    },
    {
        id: "service",
        title: "2. What Agriva provides",
        content: (
            <>
                <P>
                    Agriva is a farm management and financial tracking platform. It lets farmers and farm teams record and review their
                    operations, including:
                </P>
                <UL
                    items={[
                        "Income, expense, investment, and transaction records;",
                        "Recurring entry templates to speed up data entry;",
                        "Multi-user farm workspaces with role-based access;",
                        "Summaries, dashboards, and financial reports in your preferred currency.",
                    ]}
                />
                <P>
                    We may add, change, or remove features over time. We will try to give reasonable notice of any change that significantly
                    reduces the core functionality of the Service.
                </P>
            </>
        ),
    },
    {
        id: "eligibility",
        title: "3. Eligibility",
        content: (
            <>
                <P>
                    You must be at least <strong>18 years old</strong> (or the age of legal majority where you live, if higher) to create an
                    account. By registering you confirm that you meet this requirement and that you are legally able to enter into a contract.
                </P>
                <P>
                    The Service is not intended for children. If we learn that an account belongs to someone under 18, we may suspend or delete
                    it.
                </P>
            </>
        ),
    },
    {
        id: "accounts",
        title: "4. Accounts, roles, and farm workspaces",
        content: (
            <>
                <P>When you register, you create a farm workspace and become its <strong>Master</strong> user. The following roles exist:</P>
                <UL
                    items={[
                        <><strong>Master:</strong> the farm owner. Can manage farm settings, invite and manage farm users, create templates, and access all financial data of the farm.</>,
                        <><strong>Admin / farm staff:</strong> users with the permissions the Master grants them, which may include managing entries, templates, and investments.</>,
                        <><strong>Platform administrators:</strong> Agriva personnel who may access user and farm records only as needed to operate, secure, and support the Service.</>,
                    ]}
                />
                <P>You agree to:</P>
                <UL
                    items={[
                        "Provide accurate, current, and complete registration information and keep it up to date;",
                        "Keep your password confidential and not share your login credentials;",
                        "Notify us immediately at the support address below if you suspect unauthorized access to your account;",
                        "Remain responsible for all activity under your account and for the actions of every user you invite to your farm workspace.",
                    ]}
                />
                <P>
                    As Master, you are responsible for deciding who has access to your farm&rsquo;s data and at what permission level. Removing a
                    user from your workspace ends their access to that workspace.
                </P>
            </>
        ),
    },
    {
        id: "acceptable-use",
        title: "5. Acceptable use",
        content: (
            <>
                <P>You agree not to misuse the Service. In particular, you will not:</P>
                <UL
                    items={[
                        "Use the Service for any unlawful purpose, including fraud, money laundering, tax evasion, or financing of illegal activity;",
                        "Enter false, misleading, or fraudulent financial information in order to deceive lenders, buyers, authorities, or other people;",
                        "Attempt to access accounts, farms, or data that do not belong to you, or bypass any security or access control;",
                        "Probe, scan, or test the vulnerability of the Service, or interfere with its operation (for example through malware, denial-of-service attacks, or excessive automated requests);",
                        "Scrape, copy, reverse engineer, or resell the Service or any part of it, except where the law expressly allows it;",
                        "Upload content that is unlawful, defamatory, infringing, or harmful to others;",
                        "Use the Service to build a competing product using our non-public information.",
                    ]}
                />
                <P>We may investigate suspected violations and take action described in the &ldquo;Suspension and termination&rdquo; section.</P>
            </>
        ),
    },
    {
        id: "your-data",
        title: "6. Your data and content",
        content: (
            <>
                <P>
                    <strong>You own your data.</strong> All financial records, farm details, and other content you or your team enter into
                    Agriva (&ldquo;Your Data&rdquo;) remain yours. We do not claim ownership of Your Data.
                </P>
                <P>
                    You grant Agriva a limited, non-exclusive, worldwide licence to host, store, process, back up, and display Your Data solely
                    to provide, secure, maintain, and improve the Service for you, and as described in our <A to="/privacy">Privacy Policy</A>.
                </P>
                <P>
                    You are responsible for the accuracy and legality of Your Data and for having the right to enter any personal information
                    about other people (for example, farm staff) into the Service.
                </P>
                <P>
                    We may generate aggregated and anonymized statistics that cannot identify you or your farm, and we may use them to improve
                    the Service and to understand general usage trends.
                </P>
            </>
        ),
    },
    {
        id: "financial-disclaimer",
        title: "7. Financial information disclaimer",
        content: (
            <>
                <Callout>
                    Agriva is a record-keeping and reporting tool. It is <strong>not</strong> an accounting firm, bank, tax adviser, investment
                    adviser, or legal adviser.
                </Callout>
                <UL
                    items={[
                        "Reports, totals, and summaries are produced from the information you enter. They are only as accurate as that information.",
                        "Nothing in the Service is professional financial, tax, accounting, investment, or legal advice. Please consult a qualified professional before making important financial decisions or filing official documents.",
                        "Currency display and any conversions are provided for convenience. Rates and rounding may differ from those used by banks, tax authorities, or payment providers.",
                        "Agriva does not process payments, hold funds, or move money between accounts. Transactions in the Service are records only.",
                        "Weather, market, or agronomic information we may display is general in nature and should not be your only basis for farming decisions.",
                    ]}
                />
            </>
        ),
    },
    {
        id: "fees",
        title: "8. Fees and paid plans",
        content: (
            <>
                <P>
                    Core features of the Service may be offered free of charge. If we introduce paid plans or features, we will clearly show the
                    price, billing period, and any taxes before you are charged, and we will give you reasonable advance notice before any
                    existing free feature becomes paid.
                </P>
                <P>
                    Where paid plans apply, fees are charged in advance for the billing period you select, are non-refundable except where the
                    law requires otherwise, and you can cancel at any time to stop future charges.
                </P>
            </>
        ),
    },
    {
        id: "ip",
        title: "9. Intellectual property",
        content: (
            <>
                <P>
                    The Service, including its software, design, logos, the Agriva name and emblem, text, and graphics (excluding Your Data), is
                    owned by Agriva or its licensors and is protected by intellectual property laws.
                </P>
                <P>
                    We grant you a limited, revocable, non-exclusive, non-transferable right to use the Service for your own farm or business
                    operations in accordance with these Terms. No other rights are granted.
                </P>
                <P>
                    If you send us feedback or suggestions, you allow us to use them freely without obligation to you.
                </P>
            </>
        ),
    },
    {
        id: "availability",
        title: "10. Availability, backups, and changes",
        content: (
            <>
                <P>
                    We work to keep Agriva available and reliable, but we do not guarantee uninterrupted or error-free operation. The Service may
                    be unavailable from time to time for maintenance, upgrades, network problems, or events outside our control.
                </P>
                <P>
                    We take reasonable steps to back up data, but you remain responsible for keeping your own copies of important records. We
                    recommend exporting your key reports regularly.
                </P>
            </>
        ),
    },
    {
        id: "suspension",
        title: "11. Suspension and termination",
        content: (
            <>
                <P>
                    <strong>By you.</strong> You may stop using the Service and request deletion of your account at any time by contacting{" "}
                    <Mail address={CONTACT_EMAIL} />. If you are the Master of a farm, deleting your account may require you to transfer or
                    close the farm workspace first.
                </P>
                <P>
                    <strong>By us.</strong> We may suspend or terminate your access, with notice where reasonably possible, if you materially
                    breach these Terms, put the Service or other users at risk, use the Service unlawfully, or if we are required to do so by law.
                </P>
                <P>
                    After termination, your right to use the Service ends. We will retain or delete Your Data as described in the{" "}
                    <A to="/privacy">Privacy Policy</A>, including any records we must keep to comply with legal obligations. Sections that by
                    their nature should survive termination (such as intellectual property, disclaimers, limitation of liability, and governing
                    law) will continue to apply.
                </P>
            </>
        ),
    },
    {
        id: "warranties",
        title: "12. Disclaimer of warranties",
        content: (
            <P>
                To the maximum extent permitted by law, the Service is provided <strong>&ldquo;as is&rdquo;</strong> and{" "}
                <strong>&ldquo;as available&rdquo;</strong>, without warranties of any kind, whether express or implied, including implied
                warranties of merchantability, fitness for a particular purpose, accuracy, and non-infringement. Nothing in these Terms
                excludes any warranty or consumer right that cannot be excluded under applicable law.
            </P>
        ),
    },
    {
        id: "liability",
        title: "13. Limitation of liability",
        content: (
            <>
                <P>To the maximum extent permitted by law, Agriva and its directors, employees, and partners will not be liable for:</P>
                <UL
                    items={[
                        "Any indirect, incidental, special, consequential, or punitive damages;",
                        "Loss of profits, revenue, crops, livestock, business opportunities, goodwill, or data;",
                        "Decisions you make based on information shown in the Service.",
                    ]}
                />
                <P>
                    Our total liability for any claim arising out of or relating to the Service is limited to the greater of (a) the amount you
                    paid Agriva for the Service in the 12 months before the event giving rise to the claim, or (b) USD 100. Nothing in these Terms
                    limits liability that cannot be limited by law, such as liability for fraud or for death or personal injury caused by
                    negligence.
                </P>
            </>
        ),
    },
    {
        id: "indemnity",
        title: "14. Indemnification",
        content: (
            <P>
                You agree to indemnify and hold Agriva harmless from claims, damages, and reasonable costs (including legal fees) arising from
                your breach of these Terms, your unlawful use of the Service, or Your Data infringing the rights of a third party, except to
                the extent caused by our own fault.
            </P>
        ),
    },
    {
        id: "law",
        title: "15. Governing law and disputes",
        content: (
            <>
                <P>
                    These Terms are governed by the laws of the Republic of Cameroon, without regard to conflict-of-law rules. If you are a
                    consumer in another country, you also keep the mandatory consumer protections of your country of residence.
                </P>
                <P>
                    We encourage you to contact us first at <Mail address={LEGAL_EMAIL} /> so we can try to resolve any dispute informally. If
                    that fails, the competent courts of Yaoundé, Cameroon, will have jurisdiction, unless mandatory law gives you the right to
                    bring proceedings elsewhere.
                </P>
            </>
        ),
    },
    {
        id: "changes",
        title: "16. Changes to these Terms",
        content: (
            <P>
                We may update these Terms from time to time. If we make material changes, we will notify you by email or through a prominent
                notice in the Service before they take effect. The &ldquo;Last updated&rdquo; date at the top shows the latest version. If you
                keep using the Service after the changes take effect, you accept the updated Terms; if you do not agree, you should stop using
                the Service and may close your account.
            </P>
        ),
    },
    {
        id: "general",
        title: "17. General provisions",
        content: (
            <UL
                items={[
                    <><strong>Entire agreement:</strong> these Terms and the Privacy Policy are the complete agreement between you and Agriva about the Service.</>,
                    <><strong>Severability:</strong> if a provision is found unenforceable, the rest of the Terms stay in effect.</>,
                    <><strong>No waiver:</strong> failing to enforce a provision is not a waiver of our right to enforce it later.</>,
                    <><strong>Assignment:</strong> you may not transfer your rights under these Terms without our consent; we may transfer ours as part of a merger, acquisition, or sale of assets.</>,
                    <><strong>Force majeure:</strong> neither party is responsible for delays or failures caused by events beyond reasonable control, such as natural disasters, power or network outages, or government action.</>,
                    <><strong>Language:</strong> if these Terms are translated, the English version prevails in case of conflict.</>,
                ]}
            />
        ),
    },
    {
        id: "contact",
        title: "18. Contact us",
        content: (
            <>
                <P>Questions about these Terms? We are happy to help.</P>
                <Callout>
                    <strong>Agriva Support</strong>
                    <br />
                    General: <Mail address={CONTACT_EMAIL} />
                    <br />
                    Legal: <Mail address={LEGAL_EMAIL} />
                    <br />
                    Location: Yaoundé, Cameroon
                </Callout>
            </>
        ),
    },
];

export default function TermsOfService() {
    return (
        <LegalLayout
            icon="terms"
            title="Terms of Service"
            subtitle="The rules for using Agriva to manage your farm, your team, and your finances. We have written them to be as clear and fair as possible."
            lastUpdated="October 20, 2026"
            effectiveDate="October 20, 2026"
            sections={sections}
        />
    );
}