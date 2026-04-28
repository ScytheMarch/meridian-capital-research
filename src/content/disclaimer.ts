// Legal disclaimer content for Meridian Capital Research

export interface DisclaimerSection {
  id: string;
  heading: string;
  body: string;
}

export interface Disclaimer {
  effectiveDate: string;
  lastUpdated: string;
  entityName: string;
  shortForm: string;
  fullText: string;
  sections: DisclaimerSection[];
}

export const disclaimer: Disclaimer = {
  effectiveDate: "2024-01-01",
  lastUpdated: "2025-01-15",
  entityName: "Meridian Capital Research LLC",
  shortForm:
    "Content published by Meridian Capital Research is for informational and educational purposes only. It does not constitute investment advice, a solicitation, or an offer to buy or sell any security. Past performance is not indicative of future results. All investments involve risk, including the possible loss of principal.",

  fullText: `IMPORTANT LEGAL DISCLAIMER AND TERMS OF USE

Please read this disclaimer carefully before using any content, tools, or services provided by Meridian Capital Research LLC ("Meridian Capital Research," "we," "our," or "us"). By accessing this website, subscribing to our publications, or using our analytical tools, you acknowledge that you have read, understood, and agree to be bound by the terms set forth below.

EDUCATIONAL AND INFORMATIONAL PURPOSE ONLY

All content published by Meridian Capital Research — including but not limited to research reports, market commentary, macroeconomic analysis, fixed income strategy, equity research, analytical tools, models, charts, databases, and any other written or digital materials (collectively, "Content") — is provided solely for informational, educational, and general research purposes. Nothing contained in the Content constitutes, or should be construed as, investment advice, financial advice, trading advice, tax advice, legal advice, or any other form of professional advice.

The Content represents the opinions and analytical views of the Meridian Capital Research team based on publicly available information, proprietary analytical frameworks, and the exercise of professional judgment. These views are subject to change without notice. Publication of research or commentary does not represent a commitment to maintain, update, or revise any view or recommendation, although we strive to update material research when circumstances warrant.

NO SOLICITATION OR OFFER

Nothing in the Content constitutes or should be interpreted as a solicitation of business, an offer to buy or sell any security or financial instrument, an offer to provide investment advisory services, or a solicitation of any vote or approval in any corporate transaction. Meridian Capital Research does not manage client assets and does not enter into investment advisory relationships with individuals or institutions.

NO INVESTMENT ADVICE — CONSULT A QUALIFIED PROFESSIONAL

Investment decisions are inherently personal and depend on factors specific to each individual's financial situation, investment objectives, risk tolerance, time horizon, tax circumstances, and applicable laws and regulations. The Content does not take into account the particular investment needs, financial circumstances, or objectives of any specific reader or subscriber.

Before making any investment decision based on any information contained in or derived from the Content, you should seek independent professional advice from a qualified financial advisor, broker-dealer, registered investment advisor, tax professional, or attorney, as appropriate. Meridian Capital Research strongly encourages all readers to conduct their own due diligence and independent analysis before acting on any information presented here.

NOT A REGISTERED INVESTMENT ADVISOR

Meridian Capital Research LLC is not registered as an investment advisor with the U.S. Securities and Exchange Commission (SEC), the Financial Industry Regulatory Authority (FINRA), or any state securities regulator. We are not a broker-dealer. The Content is not provided in the capacity of a fiduciary, and we assume no fiduciary duty to any reader or subscriber.

PAST PERFORMANCE NOT INDICATIVE OF FUTURE RESULTS

Any reference to past market performance, historical returns, or the prior accuracy of analytical judgments contained in the Content is provided for informational context only. Past performance is not indicative of, and does not guarantee, future results. Markets are inherently uncertain, and even carefully reasoned analytical views may prove incorrect. Returns on any investment may be lower than, or may result in losses relative to, amounts invested.

ALL INVESTMENTS INVOLVE RISK

All investments involve risk, including the possible loss of principal. The value of investments in securities can go up as well as down. Equity securities are subject to market risk, company-specific risk, sector risk, and other factors. Fixed income securities are subject to interest rate risk, credit risk, inflation risk, and liquidity risk. International investments involve additional risks including currency risk, political risk, and differences in accounting standards. Investments in smaller or less-liquid securities involve heightened risk compared to investments in large-cap, highly liquid securities.

ACCURACY OF INFORMATION

While we endeavor to ensure that the Content is accurate and based on reliable sources, we cannot and do not warrant or represent that the Content is complete, accurate, current, or free from errors. Financial data, market prices, and other information cited in the Content are subject to change and may not reflect the most current available data. Meridian Capital Research is not responsible for any errors, omissions, or inaccuracies in the Content or for any actions taken in reliance on it.

FORWARD-LOOKING STATEMENTS

The Content may contain forward-looking statements, including projections, price targets, earnings estimates, and other prospective statements. These forward-looking statements are based on assumptions and estimates that, while believed to be reasonable at the time of publication, may prove to be incorrect. Actual results may differ materially from those projected. Forward-looking statements are not guarantees of future performance and should not be relied upon as such.

CONFLICTS OF INTEREST DISCLOSURE

Members of the Meridian Capital Research team may, from time to time, hold positions in securities discussed in our research and commentary. When a team member holds a position in a security discussed in a research report, this will be disclosed in the relevant report to the extent required. Readers should be aware that the potential for conflicts of interest exists in any research context, including ours. We maintain internal policies designed to ensure that personal securities holdings do not unduly influence our published analytical views.

Meridian Capital Research does not receive compensation from the companies it covers in exchange for research coverage. We do not accept payment from issuers in exchange for favorable analytical treatment. Our revenue is derived from subscription fees and related research services provided to independent, arms-length clients.

THIRD-PARTY CONTENT AND LINKS

The Content may include references to, or links to, third-party websites, publications, databases, or other materials. These references are provided for convenience and informational purposes only. Meridian Capital Research does not endorse, control, or take responsibility for the content, accuracy, or availability of any third-party resource. A link to or citation of a third-party source does not imply our endorsement of that source or any content therein.

LIMITATION OF LIABILITY

TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, MERIDIAN CAPITAL RESEARCH LLC, ITS MEMBERS, OFFICERS, EMPLOYEES, AND CONTRIBUTORS SHALL NOT BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM OR IN CONNECTION WITH YOUR USE OF OR RELIANCE ON THE CONTENT OR ANALYTICAL TOOLS, EVEN IF MERIDIAN CAPITAL RESEARCH HAS BEEN ADVISED OF THE POSSIBILITY OF SUCH DAMAGES. YOUR USE OF THE CONTENT IS ENTIRELY AT YOUR OWN RISK.

INTELLECTUAL PROPERTY

All Content published by Meridian Capital Research — including text, analysis, models, charts, databases, and software tools — is the proprietary intellectual property of Meridian Capital Research LLC and is protected by applicable copyright, trademark, and other intellectual property laws. Subscribers and readers are granted a limited, non-exclusive, non-transferable license to use the Content for their personal or internal business purposes. Reproduction, redistribution, republication, or commercial use of any Content without the express written consent of Meridian Capital Research is strictly prohibited.

APPLICABLE LAW AND JURISDICTION

This disclaimer and any dispute arising from its terms shall be governed by and construed in accordance with the laws of the State of New York, without regard to its conflict of law provisions. Any legal action arising from use of this website or reliance on its Content shall be subject to the exclusive jurisdiction of the state and federal courts located in New York County, New York.

CHANGES TO THIS DISCLAIMER

Meridian Capital Research reserves the right to modify this disclaimer at any time. The date of the most recent update is displayed at the top of this document. Your continued use of the website or Content following any modification constitutes your acceptance of the revised terms.

If you do not agree with any part of this disclaimer, you should discontinue use of the website and Content immediately.

For questions regarding this disclaimer, please contact: legal@meridiancapitalresearch.com`,

  sections: [
    {
      id: "educational-purpose",
      heading: "Educational and Informational Purpose Only",
      body: "All content published by Meridian Capital Research is provided solely for informational, educational, and general research purposes. Nothing contained in the Content constitutes, or should be construed as, investment advice, financial advice, trading advice, tax advice, legal advice, or any other form of professional advice. The Content represents the opinions and analytical views of the Meridian Capital Research team based on publicly available information, proprietary analytical frameworks, and the exercise of professional judgment.",
    },
    {
      id: "no-solicitation",
      heading: "No Solicitation or Offer",
      body: "Nothing in the Content constitutes or should be interpreted as a solicitation of business, an offer to buy or sell any security or financial instrument, an offer to provide investment advisory services, or a solicitation of any vote or approval in any corporate transaction. Meridian Capital Research does not manage client assets and does not enter into investment advisory relationships with individuals or institutions.",
    },
    {
      id: "consult-professional",
      heading: "Consult a Qualified Professional",
      body: "Investment decisions are inherently personal and depend on factors specific to each individual's financial situation, investment objectives, risk tolerance, time horizon, and tax circumstances. Before making any investment decision based on any information contained in or derived from the Content, you should seek independent professional advice from a qualified financial advisor, registered investment advisor, tax professional, or attorney, as appropriate.",
    },
    {
      id: "not-registered",
      heading: "Not a Registered Investment Advisor",
      body: "Meridian Capital Research LLC is not registered as an investment advisor with the SEC, FINRA, or any state securities regulator. We are not a broker-dealer. The Content is not provided in the capacity of a fiduciary, and we assume no fiduciary duty to any reader or subscriber.",
    },
    {
      id: "past-performance",
      heading: "Past Performance Not Indicative of Future Results",
      body: "Any reference to past market performance, historical returns, or the prior accuracy of analytical judgments is provided for informational context only. Past performance is not indicative of, and does not guarantee, future results. Markets are inherently uncertain, and even carefully reasoned analytical views may prove incorrect.",
    },
    {
      id: "investment-risk",
      heading: "All Investments Involve Risk",
      body: "All investments involve risk, including the possible loss of principal. Equity securities are subject to market risk, company-specific risk, and sector risk. Fixed income securities are subject to interest rate risk, credit risk, and liquidity risk. International investments involve additional risks including currency risk and political risk.",
    },
    {
      id: "conflicts-of-interest",
      heading: "Conflicts of Interest Disclosure",
      body: "Members of the Meridian Capital Research team may, from time to time, hold positions in securities discussed in our research and commentary. We maintain internal policies designed to ensure that personal securities holdings do not unduly influence our published analytical views. Meridian Capital Research does not receive compensation from companies it covers in exchange for favorable research treatment.",
    },
    {
      id: "limitation-of-liability",
      heading: "Limitation of Liability",
      body: "To the fullest extent permitted by applicable law, Meridian Capital Research LLC, its members, officers, employees, and contributors shall not be liable for any direct, indirect, incidental, special, consequential, or punitive damages arising from or in connection with your use of or reliance on the Content or analytical tools. Your use of the Content is entirely at your own risk.",
    },
    {
      id: "intellectual-property",
      heading: "Intellectual Property",
      body: "All Content published by Meridian Capital Research is the proprietary intellectual property of Meridian Capital Research LLC and is protected by applicable copyright and other intellectual property laws. Reproduction, redistribution, or commercial use of any Content without express written consent is strictly prohibited.",
    },
  ],
};
