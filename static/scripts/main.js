
'use strict';

// Load the fish records from Flask
d3.json('/api/counts').then(counts => {
    d3.json('/api/lengths').then(lengths => {

        let sites = ['Goodameavy', 'Yeo Farm', 'Great Shaugh Wood'];
        let years = ['2024', '2025', '2026'];

        let colors = {
            '2024': 'steelblue',
            '2025': 'seagreen',
            '2026': 'darkorange'
        };

        let fish = counts.filter(d =>
            sites.includes(d.site) && years.includes(d.year)
        );

        let fishLengths = lengths.filter(d =>
            sites.includes(d.site) && years.includes(d.year)
        );

        let species = [...new Set(fish.map(d => d.species))].sort();

        // Current filter selections
        let selectedGraph = 'counts';
        let selectedYear = 'All';
        let selectedSite = 'All';
        let selectedSpecies = 'All';

        // Create a new SVG for a chart
        function newChart(id) {
            let container = d3.select(id);

            container.selectAll('*').remove();

            return container.append('svg')
                .attr('viewBox', '0 0 900 500')
                .attr('role', 'img')
                .attr('aria-label', 'River Plym fish survey chart');
        }

        // Draw fine gridlines behind the chart
        function drawGrid(svg, left, top, width, height) {
            let grid = svg.append('g').attr('class', 'chart-grid');
            let lines = d3.range(0, 21);

            grid.selectAll('line.horizontal')
                .data(lines)
                .join('line')
                .attr('class', d => d % 4 === 0 ? 'major' : '')
                .attr('x1', left)
                .attr('x2', left + width)
                .attr('y1', d => top + d * height / 20)
                .attr('y2', d => top + d * height / 20);

            grid.selectAll('line.vertical')
                .data(d3.range(0, 33))
                .join('line')
                .attr('class', d => d % 4 === 0 ? 'major' : '')
                .attr('x1', d => left + d * width / 32)
                .attr('x2', d => left + d * width / 32)
                .attr('y1', top)
                .attr('y2', top + height);
        }

        // Draw vertical axis labels
        function drawYAxis(svg, maxValue, left, top, height, title) {
            let tickValues = d3.range(0, 6);

            svg.selectAll('text.y-tick')
                .data(tickValues)
                .join('text')
                .attr('class', 'y-tick')
                .attr('x', left - 12)
                .attr('y', d => top + height - d * height / 5 + 4)
                .attr('text-anchor', 'end')
                .attr('font-size', 13)
                .text(d => d * maxValue / 5);

            svg.append('text')
                .attr('x', left)
                .attr('y', top - 24)
                .attr('font-size', 15)
                .text(title);
        }

        // First graph: Fish counts by site and year
        function drawCounts() {
            let svg = newChart('#chart');

            let shownSites = selectedSite === 'All'
                ? sites : [selectedSite];

            let shownYears = selectedYear === 'All'
                ? years : [selectedYear];

            let bars = [];

            // Find counts for each surveyed site and year
            shownSites.forEach((site, i) => {
                shownYears.forEach((year, j) => {

                    let surveyExists = fish.some(d =>
                        d.site === site && d.year === year
                    );

                    if (surveyExists) {
                        let records = fish.filter(d =>
                            d.site === site &&
                            d.year === year &&
                            (selectedSpecies === 'All' ||
                             d.species === selectedSpecies)
                        );

                        bars.push({
                            site: site,
                            year: year,
                            count: records.reduce(
                                (total, d) => total + Number(d.count), 0
                            ),
                            siteIndex: i,
                            yearIndex: j
                        });
                    }
                });
            });

            // Chart positions
            let left = 75;
            let top = 95;
            let width = 775;
            let height = 320;

            let highest = bars.reduce(
                (max, d) => Math.max(max, d.count), 0
            );

            let maximum = Math.max(50, Math.ceil(highest / 50) * 50);

            let y = count =>
                top + height - count / maximum * height;

            let groupWidth = width / shownSites.length;

            let barSpacing = Math.min(
                55, groupWidth * 0.7 / shownYears.length
            );

            // Draw grid and axis
            drawGrid(svg, left, top, width, height);

            drawYAxis(
                svg, maximum, left, top, height,
                'Number of fish recorded'
            );

            // Draw bars
            svg.selectAll('rect.bar')
                .data(bars)
                .join('rect')
                .attr('class', 'bar')
                .attr('x', d =>
                    left +
                    d.siteIndex * groupWidth +
                    (groupWidth - shownYears.length * barSpacing) / 2 +
                    d.yearIndex * barSpacing
                )
                .attr('y', d => y(d.count))
                .attr('width', Math.max(12, barSpacing - 5))
                .attr('height', d => top + height - y(d.count))
                .attr('fill', d => colors[d.year]);

            // Site labels
            svg.selectAll('text.site')
                .data(shownSites)
                .join('text')
                .attr('class', 'site')
                .attr('x', (d, i) =>
                    left + (i + 0.5) * groupWidth
                )
                .attr('y', 445)
                .attr('text-anchor', 'middle')
                .attr('font-size', 14)
                .text(d => d);

            // Year legend squares
            svg.selectAll('rect.legend')
                .data(shownYears)
                .join('rect')
                .attr('class', 'legend')
                .attr('x', (d, i) => 510 + i * 110)
                .attr('y', 28)
                .attr('width', 15)
                .attr('height', 15)
                .attr('fill', d => colors[d]);

            // Year legend labels
            svg.selectAll('text.legend')
                .data(shownYears)
                .join('text')
                .attr('class', 'legend')
                .attr('x', (d, i) => 532 + i * 110)
                .attr('y', 41)
                .text(d => d);

            // Display a message if no fish match
            if (!bars.length || bars.every(d => d.count === 0)) {
                svg.append('text')
                    .attr('x', 450)
                    .attr('y', 265)
                    .attr('text-anchor', 'middle')
                    .text('No matching fish records for these filters');
            }
        }

        // Second graph: Fish counts by species
        function drawSpecies() {
            let svg = newChart('#species-chart');

            // Apply the selected filters
            let rows = fish.filter(d =>
                (selectedYear === 'All' ||
                 d.year === selectedYear) &&
                (selectedSite === 'All' ||
                 d.site === selectedSite) &&
                (selectedSpecies === 'All' ||
                 d.species === selectedSpecies)
            );

            // Calculate totals for each species
            let values = species.map(name => ({
                name: name,
                count: rows.filter(d => d.species === name)
                    .reduce(
                        (total, d) => total + Number(d.count), 0
                    )
            })).filter(d => d.count > 0);

            let left = 265;
            let top = 75;
            let width = 565;
            let height = 335;

            let highest = values.reduce(
                (max, d) => Math.max(max, d.count), 0
            );

            let maximum = Math.max(50, Math.ceil(highest / 50) * 50);

            let rowHeight = height / Math.max(values.length, 1);
            let barHeight = Math.min(30, rowHeight * 0.65);

            let x = value => left + value / maximum * width;

            // Draw grid
            drawGrid(svg, left, top, width, height);

            svg.append('text')
                .attr('x', left)
                .attr('y', 45)
                .attr('font-size', 15)
                .text('Number of fish recorded');

            // Horizontal axis labels
            svg.selectAll('text.x-tick')
                .data(d3.range(0, 6))
                .join('text')
                .attr('class', 'x-tick')
                .attr('x', d => left + d * width / 5)
                .attr('y', 440)
                .attr('font-size', 13)
                .attr('text-anchor', 'middle')
                .text(d => d * maximum / 5);

            // Draw species bars
            svg.selectAll('rect.bar')
                .data(values)
                .join('rect')
                .attr('class', 'bar')
                .attr('x', left)
                .attr('y', (d, i) =>
                    top + i * rowHeight +
                    (rowHeight - barHeight) / 2
                )
                .attr('width', d => x(d.count) - left)
                .attr('height', barHeight)
                .attr('fill', 'steelblue');

            // Species names
            svg.selectAll('text.species-name')
                .data(values)
                .join('text')
                .attr('class', 'species-name')
                .attr('x', left - 12)
                .attr('y', (d, i) =>
                    top + (i + 0.5) * rowHeight + 5
                )
                .attr('font-size', 13)
                .attr('text-anchor', 'end')
                .text(d => d.name);

            // Fish totals
            svg.selectAll('text.species-count')
                .data(values)
                .join('text')
                .attr('class', 'species-count')
                .attr('x', d => x(d.count) + 8)
                .attr('y', (d, i) =>
                    top + (i + 0.5) * rowHeight + 5
                )
                .attr('font-size', 13)
                .text(d => d.count);

            if (!values.length) {
                svg.append('text')
                    .attr('x', 450)
                    .attr('y', 265)
                    .attr('text-anchor', 'middle')
                    .text('No matching fish records for these filters');
            }
        }

        // Third graph: Largest recorded fish lengths
        function drawLengths() {
            let svg = newChart('#length-chart');

            // Find largest fish for each year
            let points = years.map((year, i) => {
                let records = fishLengths.filter(d =>
                    d.year === year &&
                    (selectedSite === 'All' ||
                     d.site === selectedSite) &&
                    (selectedSpecies === 'All' ||
                     d.species === selectedSpecies)
                );

                return {
                    year: year,
                    index: i,
                    length: records.length
                        ? records.reduce(
                            (max, d) =>
                                Math.max(max, Number(d.length)), 0
                        )
                        : null
                };
            });

            let left = 75;
            let top = 95;
            let width = 775;
            let height = 320;

            let maximum = 500;

            let x = d =>
                left + (d.index + 0.5) * width / 3;

            let y = value =>
                top + height - value / maximum * height;

            // Check whether a point should appear
            let visible = d =>
                d.length !== null &&
                (selectedYear === 'All' ||
                 d.year === selectedYear);

            drawGrid(svg, left, top, width, height);

            drawYAxis(
                svg, maximum, left, top, height,
                'Largest fish length (mm)'
            );

            // Connect consecutive years with lines
            let pairs = points.slice(0, -1).map((d, i) => ({
                first: d,
                second: points[i + 1]
            })).filter(pair =>
                visible(pair.first) && visible(pair.second)
            );

            svg.selectAll('line.fish-line')
                .data(pairs)
                .join('line')
                .attr('class', 'fish-line')
                .attr('x1', d => x(d.first))
                .attr('y1', d => y(d.first.length))
                .attr('x2', d => x(d.second))
                .attr('y2', d => y(d.second.length))
                .attr('stroke', 'steelblue')
                .attr('stroke-width', 3);

            // Draw points for each recorded year
            svg.selectAll('circle.fish-point')
                .data(points.filter(visible))
                .join('circle')
                .attr('class', 'fish-point')
                .attr('cx', d => x(d))
                .attr('cy', d => y(d.length))
                .attr('r', 6)
                .attr('fill', 'steelblue');

            // Year labels
            svg.selectAll('text.year')
                .data(points.filter(d =>
                    selectedYear === 'All' ||
                    d.year === selectedYear
                ))
                .join('text')
                .attr('class', 'year')
                .attr('x', d => x(d))
                .attr('y', 445)
                .attr('font-size', 14)
                .attr('text-anchor', 'middle')
                .text(d => d.year);

            // Length labels
            svg.selectAll('text.length')
                .data(points.filter(visible))
                .join('text')
                .attr('class', 'length')
                .attr('x', d => x(d))
                .attr('y', d => y(d.length) - 14)
                .attr('font-size', 14)
                .attr('text-anchor', 'middle')
                .text(d => d.length + ' mm');

            if (!points.some(visible)) {
                svg.append('text')
                    .attr('x', 450)
                    .attr('y', 265)
                    .attr('text-anchor', 'middle')
                    .text('No length survey records for these filters');
            }
        }

        // Display only the selected graph
        function showChart() {

            d3.select('#chart')
                .style('display',
                    selectedGraph === 'counts' ? 'block' : 'none');

            d3.select('#species-chart')
                .style('display',
                    selectedGraph === 'species' ? 'block' : 'none');

            d3.select('#length-chart')
                .style('display',
                    selectedGraph === 'lengths' ? 'block' : 'none');

            if (selectedGraph === 'counts') drawCounts();
            if (selectedGraph === 'species') drawSpecies();
            if (selectedGraph === 'lengths') drawLengths();
        }

        // Create a row of clickable filter buttons
        function makeButtons(id, choices, choose) {

            d3.select(id)
                .selectAll('button')
                .data(choices)
                .join('button')
                .attr('type', 'button')
                .attr('class', 'filter-button')
                .text(d => d.label)
                .on('click', (event, d) => {
                    choose(d.value);
                    updateDashboard();
                });
        }

        // Highlight the selected button
        function highlightButtons(id, selected) {

            d3.select(id)
                .selectAll('button')
                .classed('active', d => d.value === selected)
                .attr('aria-pressed',
                    d => String(d.value === selected));
        }

        // Update graph and button highlights
        function updateDashboard() {

            highlightButtons('#graph-buttons', selectedGraph);
            highlightButtons('#year-buttons', selectedYear);
            highlightButtons('#site-buttons', selectedSite);
            highlightButtons('#species-buttons', selectedSpecies);

            showChart();
        }

        // Graph selection buttons
        makeButtons('#graph-buttons', [
            {value: 'counts', label: 'Counts by Year'},
            {value: 'species', label: 'Counts by Species'},
            {value: 'lengths', label: 'Largest Fish Length'}
        ], value => selectedGraph = value);

        // Survey year buttons
        makeButtons('#year-buttons',
            ['All', ...years].map(value => ({
                value: value,
                label: value === 'All' ? 'All Years' : value
            })),
            value => selectedYear = value
        );

        // Survey site buttons
        makeButtons('#site-buttons',
            ['All', ...sites].map(value => ({
                value: value,
                label: value === 'All' ? 'All Sites' : value
            })),
            value => selectedSite = value
        );

        // Species buttons
        makeButtons('#species-buttons',
            ['All', ...species].map(value => ({
                value: value,
                label: value === 'All' ? 'All Species' : value
            })),
            value => selectedSpecies = value
        );

        // Reset all filters
        d3.select('#reset-filters').on('click', () => {
            selectedYear = 'All';
            selectedSite = 'All';
            selectedSpecies = 'All';

            updateDashboard();
        });

        // Display the initial dashboard
        updateDashboard();

    }).catch(error => {
        console.error('Could not load fish lengths:', error);
        d3.select('#chart')
            .text('Could not load fish lengths. Check the Flask API.');
    });

}).catch(error => {
    console.error('Could not load fish counts:', error);
    d3.select('#chart')
        .text('Could not load fish counts. Check the Flask API.');
});
