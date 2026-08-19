const fs = require('fs');

async function run() {
  const data = await fetch('http://localhost:8000/catalog').then(r => r.json());
  
  const catalogue = data;
  const featuredSection = catalogue.sections.find((s) => s.section === 'featured');
  const heroShow = featuredSection?.shows[0];
  const sections = catalogue.sections;
  
  console.log("Hero show:", heroShow ? heroShow.title : "none");
  console.log("Sections count:", sections.length);
  
  sections.forEach(section => {
    console.log(section.section, section.shows.length, "shows");
    section.shows.forEach(show => {
      // test HoverCard logic
      const categories = show.categories || [];
      const sliced = categories.slice(0, 3);
      const seasonsCount = show.seasons ? show.seasons.length : 'undefined seasons';
      
      if (!show.seasons) {
        console.log("CRASH: show.seasons is undefined for", show.title);
      }
    });
  });
  console.log("No crash!");
}
run();
