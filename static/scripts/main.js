
'use strict';

d3.json('/api/counts') // Load fish records from Flask
    .then(dataset => {

     
let fish = dataset.filter(d =>
    (d.site === 'Goodameavy' ||
     d.site === 'Yeo Farm' ||
     d.site === 'Great Shaugh Wood') &&
    ['2024', '2025', '2026'].includes(d.year)
);


let totals = d3.rollup(
    fish,
    rows => rows.reduce((total, d) => total + Number(d.count), 0),
    d => d.site,
    d => d.year
);

console.log(totals); // Show fish totals by site and year

let svg = d3.select('#chart')
    .append('svg')
    .attr('width', 800)
    .attr('height', 500);


let sites = ['Goodameavy', 'Yeo Farm', 'Great Shaugh Wood'];
let years = ['2024', '2025', '2026'];

let colors = {
    '2024': 'steelblue',
    '2025': 'seagreen',
    '2026': 'darkorange'
};

let bars = [];

// Get the totals for each site and year
sites.forEach((site, i) => {
    years.forEach((year, j) => {
        let count = totals.get(site).get(year);

        if (count !== undefined) { // Only include surveyed years
            bars.push({
                site: site,
                year: year,
                count: count,
                siteIndex: i,
                yearIndex: j
            });
        }
    });
});

let yScale = value => 450 - (value / 250) * 350; // Convert fish counts into SVG positions

// Bars for each year
svg.selectAll('rect.bar')
    .data(bars)
    .join('rect')
    .attr('class', 'bar')
    .attr('x', d => 60 + d.siteIndex * 180 + d.yearIndex * 35)
    .attr('y', d => yScale(d.count))
    .attr('width', 30)
    .attr('height', d => 450 - yScale(d.count))
    .attr('fill', d => colors[d.year]);
    

// Display site names
svg.selectAll('text')
    .data(sites)
    .join('text')
    .attr('x', (d, i) => 110 + i * 180)
    .attr('y', 475)
    .attr('text-anchor', 'middle')
    .text(d => d);


// Add coloured squares for the year legend
svg.selectAll('rect.legend')
    .data(years)
    .join('rect')
    .attr('class', 'legend')
    .attr('x', (d, i) => 60 + i * 120)
    .attr('y', 25)
    .attr('width', 15)
    .attr('height', 15)
    .attr('fill', d => colors[d]);

// Add the year labels
svg.selectAll('text.legend')
    .data(years)
    .join('text')
    .attr('class', 'legend')
    .attr('x', (d, i) => 82 + i * 120)
    .attr('y', 38)
    .text(d => d);
let ticks = [0, 50, 100, 150, 200, 250];

// Draw the vertical axis
svg.append('line')
    .attr('x1', 50)
    .attr('y1', 100)
    .attr('x2', 50)
    .attr('y2', 450)
    .attr('stroke', 'black');

// Draw tick marks
svg.selectAll('line.tick')
    .data(ticks)
    .join('line')
    .attr('class', 'tick')
    .attr('x1', 50)
    .attr('x2', 60)
    .attr('y1', d => yScale(d))
    .attr('y2', d => yScale(d))
    .attr('stroke', 'black');

// Display fish count labels
svg.selectAll('text.tick')
    .data(ticks)
    .join('text')
    .attr('class', 'tick')
    .attr('x', 45)
    .attr('y', d => yScale(d) + 4)
    .attr('text-anchor', 'end')
    .text(d => d);

// Create the year dropdown

// Create the year dropdown
let yearSelect = d3.select('#year-filter');

yearSelect.selectAll('option')
    .data(['All', ...years])
    .join('option')
    .attr('value', d => d)
    .text(d => d === 'All' ? 'All Years' : d);

// Create the site dropdown
let siteSelect = d3.select('#site-filter');

siteSelect.selectAll('option')
    .data(['All', ...sites])
    .join('option')
    .attr('value', d => d)
    .text(d => d === 'All' ? 'All Sites' : d);




// Create the species dropdown
let species = [...new Set(fish.map(d => d.species))].sort();

let speciesSelect = d3.select('#species-filter');

speciesSelect.selectAll('option')
    .data(['All', ...species])
    .join('option')
    .attr('value', d => d)
    .text(d => d === 'All' ? 'All Species' : d);

// Update the graph using all three filters
function updateBars() {
    let selectedYear = yearSelect.property('value'); // Selected year
    let selectedSite = siteSelect.property('value'); // Selected site
    let selectedSpecies = speciesSelect.property('value'); // Selected species

    // Calculate fish counts for the selected species
    bars.forEach(d => {
        let records = fish.filter(row =>
            row.site === d.site &&
            row.year === d.year &&
            (selectedSpecies === 'All' || row.species === selectedSpecies)
        );

        d.filteredCount = records.reduce(
            (total, row) => total + Number(row.count), 0
        );
    });

    // Update the bars using the selected filters
    svg.selectAll('rect.bar')
        .attr('display', d =>
            (selectedYear === 'All' || d.year === selectedYear) &&
            (selectedSite === 'All' || d.site === selectedSite)
                ? null : 'none'
        )
        .attr('y', d => yScale(d.filteredCount))
        .attr('height', d => 450 - yScale(d.filteredCount));
}

// Update the chart when a filter changes

// Update both charts when a filter changes
function updateCharts() {
    updateBars();          // Update grouped bar chart
    updateSpeciesChart();  // Update species chart
}


// Calculate the total fish recorded for each species
let speciesBars = species.map(name => ({
    name: name,
    count: fish.filter(d => d.species === name)
        .reduce((total, d) => total + Number(d.count), 0)
}));

// Create the species chart
let speciesSvg = d3.select('#species-chart')
    .append('svg')
    .attr('width', 800)
    .attr('height', 500);

// Draw the species bars
speciesSvg.selectAll('rect')
    .data(speciesBars)
    .join('rect')
    .attr('x', 250)
    .attr('y', (d, i) => 35 + i * 60)
    .attr('width', d => d.count) // Width represents fish count
    .attr('height', 30)
    .attr('fill', 'steelblue');

// Display species names
speciesSvg.selectAll('text.name')
    .data(speciesBars)
    .join('text')
    .attr('class', 'name')
    .attr('x', 240)
    .attr('y', (d, i) => 55 + i * 60)
    .attr('text-anchor', 'end')
    .text(d => d.name);

// Display fish totals
speciesSvg.selectAll('text.count')
    .data(speciesBars)
    .join('text')
    .attr('class', 'count')
    .attr('x', d => 260 + d.count)
    .attr('y', (d, i) => 55 + i * 60)
    .text(d => d.count);

// Update the species chart using the selected filters
function updateSpeciesChart() {
    let selectedYear = yearSelect.property('value'); // Selected year
    let selectedSite = siteSelect.property('value'); // Selected site
    let selectedSpecies = speciesSelect.property('value'); // Selected species

    // Calculate species totals for the selected site and year
    speciesBars.forEach(d => {
        let records = fish.filter(row =>
            row.species === d.name &&
            (selectedYear === 'All' || row.year === selectedYear) &&
            (selectedSite === 'All' || row.site === selectedSite)
        );

        d.count = records.reduce(
            (total, row) => total + Number(row.count), 0
        );
    });

    // Update bar widths and hide species with no matching records
    speciesSvg.selectAll('rect')
        .attr('width', d => d.count)
        .attr('display', d =>
            d.count > 0 && (selectedSpecies === 'All' || d.name === selectedSpecies)
                ? null : 'none'
        );

    // Update species names
    speciesSvg.selectAll('text.name')
        .attr('display', d =>
            d.count > 0 && (selectedSpecies === 'All' || d.name === selectedSpecies)
                ? null : 'none'
        );

    // Update fish totals
    speciesSvg.selectAll('text.count')
        .attr('x', d => 260 + d.count)
        .text(d => d.count)
        .attr('display', d =>
            d.count > 0 && (selectedSpecies === 'All' || d.name === selectedSpecies)
                ? null : 'none'
        );
}

// Load fish lengths from Flask
d3.json('/api/lengths')
    .then(lengths => {

        // Find the largest fish recorded each year
        let points = years.map((year, i) => {
            let records = lengths.filter(d => d.year === year);

            return {
                year: year,
                index: i,
                length: records.reduce(
                    (max, d) => Math.max(max, Number(d.length)), 0
                )
            };
        });

        // Create the line chart
        let lineSvg = d3.select('#length-chart')
            .append('svg')
            .attr('width', 800)
            .attr('height', 500);

        // Set positions for the chart
        let x = d => 120 + d.index * 200;
        let y = d => 450 - (d.length / 500) * 350;

        // Draw the horizontal axis
        lineSvg.append('line')
            .attr('x1', 80)
            .attr('y1', 450)
            .attr('x2', 600)
            .attr('y2', 450)
            .attr('stroke', 'black');

        // Draw the vertical axis
        lineSvg.append('line')
            .attr('x1', 80)
            .attr('y1', 100)
            .attr('x2', 80)
            .attr('y2', 450)
            .attr('stroke', 'black');

// Values for the fish length axis
let lengthTicks = [0, 100, 200, 300, 400, 500];

// Draw tick marks for fish lengths
lineSvg.selectAll('line.length-tick')
    .data(lengthTicks)
    .join('line')
    .attr('class', 'length-tick')
    .attr('x1', 75)
    .attr('x2', 80)
    .attr('y1', d => 450 - (d / 500) * 350)
    .attr('y2', d => 450 - (d / 500) * 350)
    .attr('stroke', 'black');

// Display the length values
lineSvg.selectAll('text.length-tick')
    .data(lengthTicks)
    .join('text')
    .attr('class', 'length-tick')
    .attr('x', 70)
    .attr('y', d => 450 - (d / 500) * 350 + 4)
    .attr('text-anchor', 'end')
    .text(d => d);

// Add a title for the vertical axis
lineSvg.append('text')
    .attr('x', 80)
    .attr('y', 75)
    .text('Fish Length (mm)');

        // Draw lines connecting the years
        lineSvg.selectAll('line.fish-line')
            .data(points.slice(0, -1))
            .join('line')
            .attr('class', 'fish-line')
            .attr('x1', d => x(d))
            .attr('y1', d => y(d))
            .attr('x2', (d, i) => x(points[i + 1]))
            .attr('y2', (d, i) => y(points[i + 1]))
            .attr('stroke', 'steelblue')
            .attr('stroke-width', 3);

        // Draw circles for each year
        lineSvg.selectAll('circle')
            .data(points)
            .join('circle')
            .attr('cx', d => x(d))
            .attr('cy', d => y(d))
            .attr('r', 6)
            .attr('fill', 'steelblue');

        // Display the years
        lineSvg.selectAll('text.year')
            .data(points)
            .join('text')
            .attr('class', 'year')
            .attr('x', d => x(d))
            .attr('y', 475)
            .attr('text-anchor', 'middle')
            .text(d => d.year);

        // Display the largest fish lengths
        lineSvg.selectAll('text.length')
            .data(points)
            .join('text')
            .attr('class', 'length')
            .attr('x', d => x(d))
            .attr('y', d => y(d) - 15)
            .attr('text-anchor', 'middle')
            .text(d => d.length);

// Update the line chart using the selected filters
function updateLengthChart() {
    let selectedYear = yearSelect.property('value'); // Selected year
    let selectedSite = siteSelect.property('value'); // Selected site
    let selectedSpecies = speciesSelect.property('value'); // Selected species

    // Find the largest fish for each year using the filters
    points.forEach(point => {
        let records = lengths.filter(d =>
            d.year === point.year &&
            (selectedSite === 'All' || d.site === selectedSite) &&
            (selectedSpecies === 'All' || d.species === selectedSpecies)
        );

        point.length = records.length
            ? records.reduce((max, d) => Math.max(max, Number(d.length)), 0)
            : null; // No records for this year
    });

    // Check whether a point should appear
    function visible(point) {
        return point.length !== null &&
            (selectedYear === 'All' || point.year === selectedYear);
    }

    // Update the circles
    lineSvg.selectAll('circle')
        .attr('display', d => visible(d) ? null : 'none')
        .attr('cy', d => visible(d) ? y(d) : 450);

    // Update the year labels
    lineSvg.selectAll('text.year')
        .attr('display', d => visible(d) ? null : 'none');

    // Update the fish length labels
    lineSvg.selectAll('text.length')
        .attr('display', d => visible(d) ? null : 'none')
        .attr('y', d => visible(d) ? y(d) - 15 : 0)
        .text(d => d.length === null ? '' : d.length);

    // Update the lines between years
    lineSvg.selectAll('line.fish-line')
        .attr('display', (d, i) =>
            visible(d) && visible(points[i + 1]) ? null : 'none'
        )
        .attr('y1', d => visible(d) ? y(d) : 450)
        .attr('y2', (d, i) =>
            visible(points[i + 1]) ? y(points[i + 1]) : 450
        );
}

// Update all three charts when a filter changes
function updateAllCharts() {
    updateCharts();       // Update our first two charts
    updateLengthChart();  // Update the line chart
}

yearSelect.on('change', updateAllCharts);
siteSelect.on('change', updateAllCharts);
speciesSelect.on('change', updateAllCharts);

updateLengthChart(); // Apply the current filters


    });

// Select which graph to display
let graphSelect = d3.select('#graph-type');


function showGraph() {
    let selectedGraph = graphSelect.property('value');

    // Show the selected graph and hide the others
    d3.select('#chart')
        .style('display', selectedGraph === 'counts' ? 'block' : 'none');

    d3.select('#species-chart')
        .style('display', selectedGraph === 'species' ? 'block' : 'none');

    d3.select('#length-chart')
        .style('display', selectedGraph === 'lengths' ? 'block' : 'none');
}


// Change graph when the dropdown changes
graphSelect.on('change', showGraph);

showGraph(); // Display the first graph initially

console.log(fish); // Display our filtered fish records

}); // End of d3.json()


