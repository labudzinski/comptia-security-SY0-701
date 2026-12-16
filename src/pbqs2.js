/* Additional original PBQs: 3 per pool, appended to window.PBQS (7 per pool in total). */
(() => {
  const S = (opts, ans) => ({ opts, ans });
  const ACTIONS = ["Enable", "Disable"];

  const extra = [
    [ // pool 1
      {
        type: "match", d: 2, obj: "2.1", title: "Threat actors",
        prompt: "Drag the threat actor that BEST matches each description. Not all threat actors will be used.",
        reuse: false,
        targets: [
          { text: "Well-funded group conducting long-term espionage against a defense contractor on behalf of a government.", answer: "Nation-state" },
          { text: "Group defaces a company website to protest the company's environmental policies.", answer: "Hacktivist" },
          { text: "A disgruntled database administrator copies customer records before resigning.", answer: "Insider threat" },
          { text: "Criminal group runs ransomware campaigns and launders the payments.", answer: "Organized crime" },
          { text: "Teenager runs a downloaded exploit script against random websites to gain notoriety.", answer: "Unskilled attacker" },
          { text: "A marketing team signs up for an unapproved file-sharing SaaS and uploads client data.", answer: "Shadow IT" },
        ],
        tiles: ["Nation-state", "Hacktivist", "Insider threat", "Organized crime", "Unskilled attacker", "Shadow IT", "Competitor", "Script kiddie bot"],
        x: "Nation-states have the most resources and espionage motives, hacktivists act on ideology, insiders abuse legitimate access, organized crime seeks money, unskilled attackers use others' tools, and shadow IT is unsanctioned technology used by employees.",
      },
      {
        type: "table", d: 3, obj: "3.3", title: "Data protection methods",
        prompt: "For each requirement, select the data state and the protection method that BEST meets it.",
        columns: ["Requirement", "Data state", "Method"],
        rows: [
          ["Billing system must charge customers monthly without storing card numbers.", S(["Data at rest", "Data in transit", "Data in use"], "Data at rest"), S(["Tokenization", "Masking", "Full-disk encryption", "TLS 1.3", "Secure enclave"], "Tokenization")],
          ["Call center agents may see only the last four digits of a customer's account number.", S(["Data at rest", "Data in transit", "Data in use"], "Data in use"), S(["Tokenization", "Masking", "Full-disk encryption", "TLS 1.3", "Secure enclave"], "Masking")],
          ["Sales laptops may be lost while traveling.", S(["Data at rest", "Data in transit", "Data in use"], "Data at rest"), S(["Tokenization", "Masking", "Full-disk encryption", "TLS 1.3", "Secure enclave"], "Full-disk encryption")],
          ["A mobile app sends health records to the API.", S(["Data at rest", "Data in transit", "Data in use"], "Data in transit"), S(["Tokenization", "Masking", "Full-disk encryption", "TLS 1.3", "Secure enclave"], "TLS 1.3")],
          ["Encryption keys must be protected while being processed in memory.", S(["Data at rest", "Data in transit", "Data in use"], "Data in use"), S(["Tokenization", "Masking", "Full-disk encryption", "TLS 1.3", "Secure enclave"], "Secure enclave")],
        ],
        x: "Tokenization removes stored card numbers, masking hides data while it is displayed (in use), FDE protects data at rest on lost devices, TLS protects data in transit, and secure enclaves protect data in use in memory.",
      },
      {
        type: "order", d: 4, obj: "4.2", title: "Hard drive decommissioning",
        prompt: "A server that stored confidential data is being retired. Drag the steps into the correct order.",
        items: ["Back up data required by the retention policy", "Remove the server from production and revoke its access", "Sanitize the drives with an approved wiping method", "Physically destroy the drives", "Obtain a certificate of destruction", "Update the asset inventory"],
        x: "Preserve required data first, take the system out of service, sanitize, destroy, document with a certificate of destruction, and finally update the inventory so the asset is no longer tracked as active.",
      },
    ],
    [ // pool 2
      {
        type: "match", d: 4, obj: "4.5", title: "Email security",
        prompt: "Drag the email security technology onto its description. Not all technologies will be used.",
        reuse: false,
        targets: [
          { text: "DNS TXT record listing the IP addresses allowed to send mail for the domain.", answer: "SPF" },
          { text: "Adds a cryptographic signature to message headers that receivers verify with a public key in DNS.", answer: "DKIM" },
          { text: "Tells receiving servers to quarantine or reject messages that fail alignment checks and sends aggregate reports.", answer: "DMARC" },
          { text: "Appliance or cloud service that filters spam, malware and malicious links before delivery.", answer: "Secure email gateway" },
          { text: "Lets users sign and encrypt individual messages end to end using certificates.", answer: "S/MIME" },
        ],
        tiles: ["SPF", "DKIM", "DMARC", "Secure email gateway", "S/MIME", "POP3", "SMTP relay"],
        x: "SPF authorizes senders, DKIM signs messages, DMARC sets policy and reporting based on SPF/DKIM, a secure email gateway filters content, and S/MIME provides end-to-end signing and encryption.",
      },
      {
        type: "table", d: 3, obj: "3.4", title: "Disaster recovery planning",
        prompt: "Use the business impact analysis results to select the recovery site and data protection method for each system. Choose the LEAST expensive option that meets the requirements.",
        columns: ["System", "RTO", "RPO", "Recovery site", "Data protection"],
        rows: [
          ["Online trading platform", "15 minutes", "Near zero", S(["Hot site", "Warm site", "Cold site"], "Hot site"), S(["Synchronous replication", "Nightly backups", "Weekly full backups"], "Synchronous replication")],
          ["HR system", "24 hours", "24 hours", S(["Hot site", "Warm site", "Cold site"], "Warm site"), S(["Synchronous replication", "Nightly backups", "Weekly full backups"], "Nightly backups")],
          ["Records archive", "2 weeks", "1 week", S(["Hot site", "Warm site", "Cold site"], "Cold site"), S(["Synchronous replication", "Nightly backups", "Weekly full backups"], "Weekly full backups")],
        ],
        x: "Tight RTO/RPO needs a hot site with real-time replication. A 24-hour RTO/RPO fits a warm site with nightly backups. Multi-week tolerances can use a cold site and weekly backups at the lowest cost.",
      },
      {
        type: "match", d: 3, obj: "3.1", title: "Architecture models",
        prompt: "Drag the architecture model that BEST matches each description. Not all models will be used.",
        reuse: false,
        targets: [
          { text: "Customer manages the OS and applications; the provider manages hardware and virtualization.", answer: "IaaS" },
          { text: "Customer deploys code; the provider manages the runtime, OS and hardware.", answer: "PaaS" },
          { text: "Customer only manages users and data in a finished application.", answer: "SaaS" },
          { text: "Functions run on demand and are billed per execution with no servers to manage.", answer: "Serverless" },
          { text: "Network and server configuration is defined in version-controlled templates.", answer: "Infrastructure as code" },
          { text: "Applications are packaged with their dependencies and share the host kernel.", answer: "Containerization" },
          { text: "The control plane is separated from the data plane and managed centrally by software.", answer: "SDN" },
        ],
        tiles: ["IaaS", "PaaS", "SaaS", "Serverless", "Infrastructure as code", "Containerization", "SDN", "Air-gapped network", "Mainframe"],
        x: "Responsibility shifts to the provider from IaaS to PaaS to SaaS. Serverless runs functions on demand, IaC defines infrastructure in code, containers share the kernel, and SDN separates the control and data planes.",
      },
    ],
    [ // pool 3
      {
        type: "table", d: 2, obj: "2.5", title: "Server hardening",
        prompt: "A new Linux web server will be placed in the DMZ. Select whether each setting should be enabled or disabled to harden the server.",
        columns: ["Setting", "Action"],
        rows: [
          ["Telnet service", S(ACTIONS, "Disable")],
          ["SSH key-based authentication", S(ACTIONS, "Enable")],
          ["Direct root login over SSH", S(ACTIONS, "Disable")],
          ["Host-based firewall allowing only TCP 443 and 22 from the admin subnet", S(ACTIONS, "Enable")],
          ["Anonymous FTP", S(ACTIONS, "Disable")],
          ["Automatic security updates", S(ACTIONS, "Enable")],
          ["Default vendor account", S(ACTIONS, "Disable")],
          ["Centralized log forwarding to the SIEM", S(ACTIONS, "Enable")],
        ],
        x: "Remove insecure or unnecessary services and accounts (Telnet, anonymous FTP, default accounts, direct root login), and enable strong authentication, a host firewall, patching and logging.",
      },
      {
        type: "match", d: 5, obj: "5.3", title: "Agreement types",
        prompt: "Drag the agreement type onto its description. Not all agreement types will be used.",
        reuse: false,
        targets: [
          { text: "Defines measurable performance targets such as 99.95% uptime and penalties for missing them.", answer: "SLA" },
          { text: "Non-binding statement of intent between two parties to work together.", answer: "MOU" },
          { text: "Umbrella contract that sets the general terms for all future work orders.", answer: "MSA" },
          { text: "Describes the specific deliverables, timeline and acceptance criteria for one project.", answer: "SOW" },
          { text: "Legally prevents a vendor from disclosing the company's confidential information.", answer: "NDA" },
          { text: "Agreement between business partners covering their joint operations and responsibilities.", answer: "BPA" },
        ],
        tiles: ["SLA", "MOU", "MSA", "SOW", "NDA", "BPA", "AUP", "EULA"],
        x: "SLA = service levels, MOU = intent (usually non-binding), MSA = master terms, SOW = specific project work, NDA = confidentiality, BPA = business partnership.",
      },
      {
        type: "order", d: 5, obj: "5.5", title: "Penetration test phases",
        prompt: "Drag the phases of an authorized penetration test into the correct order.",
        items: ["Agree on scope and rules of engagement", "Passive reconnaissance", "Active scanning and enumeration", "Exploitation", "Lateral movement and persistence", "Reporting and cleanup"],
        x: "Authorization and scope come first, then passive and active reconnaissance, exploitation, post-exploitation (pivoting, persistence), and finally reporting and removal of test artifacts.",
      },
    ],
    [ // pool 4
      {
        type: "match", d: 2, obj: "2.4", title: "Indicators of compromise",
        prompt: "Drag the indicator onto the observation that BEST describes it. Not all indicators will be used.",
        reuse: false,
        targets: [
          { text: "A user signs in from Warsaw and, 10 minutes later, from São Paulo.", answer: "Impossible travel" },
          { text: "The help desk receives many calls from users who cannot log in after repeated failures.", answer: "Account lockout" },
          { text: "The same account has active sessions on two workstations in different buildings at once.", answer: "Concurrent session usage" },
          { text: "A server's CPU stays at 100% and outbound traffic triples overnight.", answer: "Resource consumption" },
          { text: "Security logs for a domain controller are empty for a three-hour window.", answer: "Missing logs" },
          { text: "The proxy shows repeated attempts to reach a newly registered domain flagged as malicious.", answer: "Blocked content" },
        ],
        tiles: ["Impossible travel", "Account lockout", "Concurrent session usage", "Resource consumption", "Missing logs", "Blocked content", "Out-of-cycle logging", "Published documentation"],
        x: "Each observation maps to an SY0-701 indicator of malicious activity; missing logs often mean an attacker cleared them, and blocked content shows attempted contact with malicious destinations.",
      },
      {
        type: "table", d: 4, obj: "4.1", title: "Mobile device deployment",
        prompt: "Select the deployment model and management approach that BEST fit each scenario.",
        columns: ["Scenario", "Deployment model", "Management approach"],
        rows: [
          ["Employees use their own phones; the company must be able to wipe only corporate data.", S(["BYOD", "COPE", "CYOD"], "BYOD"), S(["Full-device MDM enrollment", "Containerization (work profile)", "No management"], "Containerization (work profile)")],
          ["The company buys and owns the phones but allows reasonable personal use.", S(["BYOD", "COPE", "CYOD"], "COPE"), S(["Full-device MDM enrollment", "Containerization (work profile)", "No management"], "Full-device MDM enrollment")],
          ["Employees choose a model from an approved list; the company purchases and owns it.", S(["BYOD", "COPE", "CYOD"], "CYOD"), S(["Full-device MDM enrollment", "Containerization (work profile)", "No management"], "Full-device MDM enrollment")],
        ],
        x: "BYOD devices belong to the user, so corporate data is separated in a container that can be wiped selectively. Corporate-owned devices (COPE, CYOD) are fully enrolled in MDM.",
      },
      {
        type: "order", d: 4, obj: "4.6", title: "SAML single sign-on",
        prompt: "Drag the steps of an SP-initiated SAML single sign-on into the correct order.",
        items: ["User requests a resource from the service provider (SP)", "SP redirects the browser to the identity provider (IdP) with a SAML request", "User authenticates to the IdP", "IdP issues a signed SAML assertion", "Browser posts the assertion to the SP", "SP validates the signature and grants access"],
        x: "In SP-initiated SAML the SP redirects to the IdP, the IdP authenticates the user and returns a signed assertion through the browser, and the SP validates it before granting access.",
      },
    ],
    [ // pool 5
      {
        type: "match", d: 2, obj: "2.5", title: "Mitigation techniques",
        prompt: "Drag the mitigation technique that BEST addresses each scenario. Not all techniques will be used.",
        reuse: false,
        targets: [
          { text: "Only approved executables may run on point-of-sale terminals.", answer: "Application allow list" },
          { text: "Building management systems are moved to their own VLAN separated from user devices.", answer: "Segmentation" },
          { text: "A workstation showing signs of compromise is removed from the network for analysis.", answer: "Isolation" },
          { text: "A vendor releases a fix for a remotely exploitable vulnerability.", answer: "Patching" },
          { text: "Help desk staff receive only the rights needed to reset passwords.", answer: "Least privilege" },
          { text: "Group Policy re-applies the approved security baseline every 90 minutes.", answer: "Configuration enforcement" },
          { text: "An unused legacy file server is retired and its data securely destroyed.", answer: "Decommissioning" },
        ],
        tiles: ["Application allow list", "Segmentation", "Isolation", "Patching", "Least privilege", "Configuration enforcement", "Decommissioning", "Encryption", "Monitoring"],
        x: "These are the SY0-701 mitigation techniques: allow listing restricts execution, segmentation separates networks, isolation contains compromised assets, patching fixes flaws, least privilege limits rights, configuration enforcement maintains baselines, and decommissioning removes unneeded assets.",
      },
      {
        type: "table", d: 4, obj: "4.5", title: "Secure protocol replacement",
        prompt: "An audit found insecure protocols in use. Select the secure replacement and its default port for each.",
        columns: ["Insecure protocol", "Secure replacement", "Default port"],
        rows: [
          ["Telnet", S(["SSH", "SFTP", "HTTPS", "LDAPS", "SNMPv3", "IMAPS"], "SSH"), S(["22", "161", "443", "636", "993", "3389"], "22")],
          ["HTTP", S(["SSH", "SFTP", "HTTPS", "LDAPS", "SNMPv3", "IMAPS"], "HTTPS"), S(["22", "161", "443", "636", "993", "3389"], "443")],
          ["LDAP", S(["SSH", "SFTP", "HTTPS", "LDAPS", "SNMPv3", "IMAPS"], "LDAPS"), S(["22", "161", "443", "636", "993", "3389"], "636")],
          ["SNMPv1", S(["SSH", "SFTP", "HTTPS", "LDAPS", "SNMPv3", "IMAPS"], "SNMPv3"), S(["22", "161", "443", "636", "993", "3389"], "161")],
          ["IMAP", S(["SSH", "SFTP", "HTTPS", "LDAPS", "SNMPv3", "IMAPS"], "IMAPS"), S(["22", "161", "443", "636", "993", "3389"], "993")],
        ],
        x: "Telnet → SSH (22), HTTP → HTTPS (443), LDAP → LDAPS (636), SNMPv1/v2c → SNMPv3 (still UDP 161, but with authentication and encryption), IMAP → IMAPS (993).",
      },
      {
        type: "match", d: 2, obj: "2.3", title: "Vulnerability types",
        prompt: "Drag the vulnerability type onto each description. Not all types will be used.",
        reuse: false,
        targets: [
          { text: "A program writes more data into a fixed-length memory region than it can hold.", answer: "Buffer overflow" },
          { text: "A file is checked for permissions and then swapped by an attacker before it is used.", answer: "Race condition (TOCTOU)" },
          { text: "Malware in a guest VM breaks out and accesses the hypervisor.", answer: "VM escape" },
          { text: "An attacker exploits a flaw for which no patch or public advisory exists.", answer: "Zero-day" },
          { text: "A storage bucket containing customer files is publicly readable.", answer: "Misconfiguration" },
          { text: "A user installs an app from a website instead of the official store.", answer: "Sideloading" },
        ],
        tiles: ["Buffer overflow", "Race condition (TOCTOU)", "VM escape", "Zero-day", "Misconfiguration", "Sideloading", "Typosquatting", "Pretexting"],
        x: "Buffer overflows and race conditions are application flaws, VM escape is a virtualization flaw, zero-days have no fix yet, open buckets are cloud misconfigurations, and sideloading bypasses mobile app store vetting. Typosquatting and pretexting are threat vectors, not vulnerabilities.",
      },
    ],
  ];

  extra.forEach((items, i) => window.PBQS[i].push(...items));
})();
