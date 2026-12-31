// Stories about Puerto Princesa as reported by outside news sources. Each
// entry links to the original article and names who published it. Do not
// fabricate entries: add only real, published articles with working URLs.
// Our own write-ups live on the blog (see BLOG_URL), not here.

export const BLOG_URL = 'https://blog.betterpuertoprincesa.org/';

export interface NewsItem {
  id: string;
  title: string;
  date: string;
  /** Publisher name as shown to readers, e.g. "City Government of Puerto Princesa". */
  source: string;
  category: string;
  summary: string;
  url: string;
}

export const news: NewsItem[] = [
  {
    id: 'mayor-bayron-supports-lgsf-initiatives',
    title: 'Mayor Bayron Supports National Government Program Initiatives',
    date: '2026-03-06',
    source: 'City Government of Puerto Princesa',
    category: 'Announcement',
    summary:
      'Mayor Lucilo R. Bayron reaffirmed the support of the City Government of Puerto Princesa for national priority programs after participating in the Cities Information Session on the Local Government Support Fund (LGSF).',
    url: 'https://puertoprincesa.ph/articles/mayor-bayron-supports-national-government-program-initiatives/',
  },
  {
    id: 'puerto-princesa-cmci-2024-ranking',
    title: 'Puerto Princesa Ranked Among Most Competitive Cities in DTI Index',
    date: '2026-03-31',
    source: 'City Government of Puerto Princesa',
    category: 'Announcement',
    summary:
      'Puerto Princesa achieved a ranking of 16th overall among Highly Urbanized Cities in the Cities and Municipalities Competitiveness Index (CMCI) with a score of 40.23.',
    url: 'https://puertoprincesa.ph/articles/puerto-princesa-among-most-competitive-cities-in-2024-dti-index/',
  },
  {
    id: 'subaraw-festival-2026-success',
    title: 'Subaraw Biodiversity Festival 2026 Closes',
    date: '2026-11-12',
    source: 'City Government of Puerto Princesa',
    category: 'Announcement',
    summary:
      'Mayor Lucilo R. Bayron called the Subaraw Biodiversity Festival 2026 a great success at its closing program on November 11, and said he wants it to grow into an international event.',
    url: 'https://puertoprincesa.ph/articles/mayor-bayron-subaraw-biodiversity-festival-2026-is-a-great-success/',
  },
  {
    id: 'irawan-standard-day-care-center',
    title: 'New Day Care Center Opens in Barangay Irawan',
    date: '2026-11-17',
    source: 'City Government of Puerto Princesa',
    category: 'Announcement',
    summary:
      'The city turned over a Standard Day Care Center in Barangay Irawan with a playground, kitchen and perimeter fence.',
    url: 'https://puertoprincesa.ph/articles/mayor-bayron-sa-inagurasyon-ng-standard-day-care-center-sa-irawan-mahalaga-ang-edukasyon-upang-maputol-ang-vicious-cycle-of-poverty/',
  },
  {
    id: 'inagawan-sub-solar-streetlights',
    title: '100 Solar Streetlights Switched On in Inagawan-Sub',
    date: '2026-11-17',
    source: 'City Government of Puerto Princesa',
    category: 'Announcement',
    summary:
      'The city inaugurated 100 solar streetlights in Sitio Tagumpay, Barangay Inagawan-Sub, a project costing ₱13,843,200.',
    url: 'https://puertoprincesa.ph/articles/mayor-bayron-turned-100-solar-streetlights-in-sitio-tagumpay-brgy-in-sub/',
  },
  {
    id: 'ecitizen-card-fee-covered',
    title: 'City to Cover ₱150 E-Card Fee for Seniors, PWDs and Solo Parents',
    date: '2026-12-01',
    source: 'City Government of Puerto Princesa',
    category: 'Announcement',
    summary:
      "The city will pay the ₱150 fee for the first e-citizen's card of senior citizens, PWDs and solo parents. The mayor said DBP representatives will start visiting beneficiaries in January 2027.",
    url: 'https://puertoprincesa.ph/articles/mayor-bayron-city-government-to-answer-%e2%82%b1150-payment-for-seniors-pwd-and-solo-parents-e-citizens-card/',
  },
  {
    id: 'q4-2026-peace-order-report',
    title: 'City Reports Fewer Crimes and Fire Incidents',
    date: '2026-12-01',
    source: 'City Government of Puerto Princesa',
    category: 'Announcement',
    summary:
      'City police reported 61 crime incidents from October 1 to November 15, 2026, down from 107 in the same period of 2025. The fire bureau also reported fewer fires.',
    url: 'https://puertoprincesa.ph/articles/mayor-bayron-leads-the-4th-quarter-city-peace-and-order-council-meeting-reduction-of-crime-and-fire-incidents-reported/',
  },
  {
    id: 'sta-lucia-smart-city-megaworld',
    title: 'Mayor Pitches Sta. Lucia Smart City to Megaworld',
    date: '2026-12-01',
    source: 'City Government of Puerto Princesa',
    category: 'Announcement',
    summary:
      'Mayor Bayron invited Megaworld to take part in a proposed tourism, business and convention hub on the Sta. Lucia estate, and to send a technical team to see the site.',
    url: 'https://puertoprincesa.ph/articles/mayor-bayron-presents-sta-lucia-smart-city-vision-to-megaworld/',
  },
  {
    id: 'q4-2026-drrm-council-meeting',
    title: 'Disaster Council Discusses Evacuation and Response Plans',
    date: '2026-12-06',
    source: 'City Government of Puerto Princesa',
    category: 'Announcement',
    summary:
      'The City DRRM Council discussed the weather outlook up to early 2027 and proposals that include making the Magarwak Multipurpose Facility a permanent evacuation center.',
    url: 'https://puertoprincesa.ph/articles/mayor-bayron-leads-the-4th-quarter-meeting-of-city-drrm-council/',
  },
  {
    id: 'medcom-24-hour-birthing-facility',
    title: 'MedCom Birthing Facility Stays Open 24 Hours',
    date: '2026-12-14',
    source: 'City Government of Puerto Princesa',
    category: 'Announcement',
    summary:
      'Six mothers gave birth safely on December 11 and 12 at the Puerto Princesa City Medical Complex birthing facility, which operates around the clock.',
    url: 'https://puertoprincesa.ph/articles/six-mothers-safely-born-in-two-days-24-hour-service-of-medcom-birthing-facility-continues/',
  },
];
