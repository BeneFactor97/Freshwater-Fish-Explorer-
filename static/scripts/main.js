
'use strict';

const sites = ['Goodameavy', 'Yeo Farm', 'Great Shaugh Wood'];
const years = ['2024', '2025', '2026'];
const yearColours = {'2024': '#173B4D', '2025': '#347B98', '2026': '#75B8D3'};
const siteColours = ['#173B4D', '#347B98', '#75B8D3'];

let species = [];
let surveys = [];
let counts = [];
let lengths = [];

let graph = 'counts';
let style = 'vertical';
let year = 'All';
let site = 'All';
let fishSpecies = 'All';

function makeButtons(id, options, clicked) {
    d3.select(id).selectAll('button')
        .data(options)                                 // Reads the button options
        .join('button')                                // Creates the buttons
        .attr('type', 'button')
        .attr('class', 'filter-button')
        .text(d => d.label)                            // Displays each name
        .on('click', (event, d) => clicked(d.value));
}

function markSelected(id, value) {
    d3.select(id).selectAll('button')
        .attr('class', d => d.value === value
            ? 'filter-button active' : 'filter-button')
        .attr('aria-pressed', d => String(d.value === value));
}

function loadData() {
    let filters = '?year=' + year
        + '&site=' + site
        + '&species=' + fishSpecies;

    d3.json('/api/counts' + filters)                  // Reads fish counts from Flask
        .then(data => {
            counts = data;
            return d3.json('/api/lengths' + filters); // Reads fish lengths from Flask
        })
        .then(data => {
            lengths = data;
            updateDashboard();                       // Updates the graph
        });
}

function makeChart() {
    d3.select('#chart').selectAll('*').remove();       // Clears the old graph

    return d3.select('#chart').append('svg')
        .attr('viewBox', '0 0 900 500')
        .attr('width', '100%')
        .attr('role', 'img')
        .attr('aria-label', 'River Plym fish survey chart');
}

function showNoData(svg) {
    svg.append('text')
        .attr('x', 450)
        .attr('y', 250)
        .attr('text-anchor', 'middle')
        .text('No records match the selected filters');
}

function getBars() {
    let bars = [];

    if (graph === 'counts') {
        for (let place of sites) {
            for (let date of years) {
                if (site !== 'All' && site !== place) continue;
                if (year !== 'All' && year !== date) continue;

                let surveyed = surveys.filter(d =>
                    d.site === place && String(d.year) === date
                ).length > 0;

                if (!surveyed) continue;             // A missing survey is not zero fish

                let records = counts.filter(d =>
                    d.site === place && String(d.year) === date
                );

                let total = 0;
                for (let record of records) {
                    total += Number(record.count);     // Adds fish counts together
                }

                bars.push({
                    label: place + ' ' + date,
                    site: place,
                    year: date,
                    value: total,
                    colour: yearColours[date]
                });
            }
        }
    }

    if (graph === 'species') {
        for (let name of species) {
            if (fishSpecies !== 'All' && fishSpecies !== name) continue;

            let records = counts.filter(d => d.species === name);

            let total = 0;
            for (let record of records) {
                total += Number(record.count);
            }

            if (total > 0) {
                bars.push({
                    label: name,
                    value: total,
                    colour: '#347B98'
                });
            }
        }
    }

    if (graph === 'lengths') {
        for (let date of years) {
            if (year !== 'All' && year !== date) continue;

            let records = lengths.filter(d => String(d.year) === date);

            if (records.length > 0) {
                bars.push({
                    label: date,
                    value: d3.max(records, d => d.length),
                    colour: '#347B98'
                });
            }
        }
    }

    return bars;
}

function drawBars(horizontal) {
    let svg = makeChart();
    let bars = getBars();

    if (!bars.length) return showNoData(svg);

    const left = horizontal ? 260 : 90;
    const right = 850;
    const top = 85;
    const bottom = horizontal ? 420 : 375;
    const maximum = d3.max(bars, d => d.value) || 1;

    if (horizontal) {
        let x = d3.scaleLinear()
            .domain([0, maximum])
            .nice()
            .range([left, right]);

        let y = d3.scaleBand()
            .domain(bars.map(d => d.label))
            .range([top, bottom])
            .padding(0.2);

        svg.append('g')
            .attr('transform', `translate(0,${bottom})`)
            .call(d3.axisBottom(x).ticks(5));

        svg.append('g')
            .attr('transform', `translate(${left},0)`)
            .call(d3.axisLeft(y));

        svg.selectAll('rect.bar')
            .data(bars)
            .join('rect')
            .attr('class', 'bar')
            .attr('x', left)
            .attr('y', d => y(d.label))
            .attr('width', d => x(d.value) - left)
            .attr('height', y.bandwidth())
            .attr('fill', d => d.colour);

    } else {
        let y = d3.scaleLinear()
            .domain([0, maximum])
            .nice()
            .range([bottom, top]);

        svg.append('g')
            .attr('transform', `translate(${left},0)`)
            .call(d3.axisLeft(y).ticks(5));

        let barX;
        let barWidth;

        if (graph === 'counts') {
            let shownSites = sites.filter(d =>
                site === 'All' || site === d
            );

            let shownYears = years.filter(d =>
                year === 'All' || year === d
            );

            let group = d3.scaleBand()
                .domain(shownSites)
                .range([left, right])
                .padding(0.25);

            let inner = d3.scaleBand()
                .domain(shownYears)
                .range([0, group.bandwidth()])
                .padding(0.08);

            barX = d => group(d.site) + inner(d.year);
            barWidth = inner.bandwidth();

            svg.append('g')
                .attr('transform', `translate(0,${bottom})`)
                .call(d3.axisBottom(group));

            shownYears.forEach((date, i) => {
                svg.append('rect')
                    .attr('x', 550 + i * 100)
                    .attr('y', 30)
                    .attr('width', 13)
                    .attr('height', 13)
                    .attr('fill', yearColours[date]);

                svg.append('text')
                    .attr('x', 568 + i * 100)
                    .attr('y', 42)
                    .attr('font-size', 13)
                    .text(date);
            });                                      // Displays the year legend

        } else {
            let x = d3.scaleBand()
                .domain(bars.map(d => d.label))
                .range([left, right])
                .padding(0.2);

            barX = d => x(d.label);
            barWidth = x.bandwidth();

            svg.append('g')
                .attr('transform', `translate(0,${bottom})`)
                .call(d3.axisBottom(x))
                .selectAll('text')
                .attr('transform', 'rotate(-30)')
                .style('text-anchor', 'end');
        }

        svg.selectAll('rect.bar')
            .data(bars)
            .join('rect')
            .attr('class', 'bar')
            .attr('x', barX)
            .attr('y', d => y(d.value))
            .attr('width', barWidth)
            .attr('height', d => bottom - y(d.value))
            .attr('fill', d => d.colour);
    }

    svg.append('text')
        .attr('x', left)
        .attr('y', 55)
        .text(graph === 'lengths'
            ? 'Largest fish length (mm)'
            : 'Number of fish recorded');
}

function drawLine() {
    let svg = makeChart();

    const left = 90;
    const right = 850;
    const top = 85;
    const bottom = 405;

    let lines = [];

    if (graph === 'counts') {
        sites.forEach((place, i) => {
            if (site !== 'All' && site !== place) return;

            let points = years.map(date => {
                let surveyed = surveys.filter(d =>
                    d.site === place && String(d.year) === date
                ).length > 0;

                let records = counts.filter(d =>
                    d.site === place && String(d.year) === date
                );

                let total = 0;
                for (let record of records) {
                    total += Number(record.count);
                }

                let value = surveyed && (year === 'All' || year === date)
                    ? total : null;

                return {
                    year: date,
                    value: value
                };
            });

            lines.push({
                name: place,
                colour: siteColours[i],
                points: points
            });
        });
    }

    if (graph === 'lengths') {
        let points = years.map(date => {
            let records = lengths.filter(d => String(d.year) === date);

            let value = records.length
                ? d3.max(records, d => d.length)
                : null;

            return {
                year: date,
                value: value
            };
        });

        lines.push({
            name: 'Largest length',
            colour: '#347B98',
            points: points
        });
    }

    let values = [];

    for (let line of lines) {
        for (let point of line.points) {
            if (point.value !== null) {
                values.push(point.value);
            }
        }
    }

    if (!values.length) return showNoData(svg);

    let x = d3.scalePoint()
        .domain(years)
        .range([left + 80, right - 80]);

    let y = d3.scaleLinear()
        .domain([0, d3.max(values) || 1])
        .nice()
        .range([bottom, top]);

    svg.append('g')
        .attr('transform', `translate(${left},0)`)
        .call(d3.axisLeft(y).ticks(5));

    svg.append('g')
        .attr('transform', `translate(0,${bottom})`)
        .call(d3.axisBottom(x));

    let lineGen = d3.line()                           // Creates the line chart
        .x(d => x(d.year))
        .y(d => y(d.value));

    lines.forEach((line, i) => {
        let points = line.points.filter(d => d.value !== null);

        svg.append('path')
            .datum(points)
            .attr('fill', 'none')
            .attr('stroke', line.colour)
            .attr('stroke-width', 3)
            .attr('d', lineGen);

        svg.selectAll('circle.point' + i)
            .data(points)
            .join('circle')
            .attr('class', 'point' + i)
            .attr('cx', d => x(d.year))
            .attr('cy', d => y(d.value))
            .attr('r', 6)
            .attr('fill', line.colour);

        if (graph === 'counts') {
            svg.append('rect')
                .attr('x', 250 + i * 190)
                .attr('y', 30)
                .attr('width', 13)
                .attr('height', 13)
                .attr('fill', line.colour);

            svg.append('text')
                .attr('x', 268 + i * 190)
                .attr('y', 42)
                .attr('font-size', 13)
                .text(line.name);
        }
    });

    svg.append('text')
        .attr('x', left)
        .attr('y', 55)
        .text(graph === 'lengths'
            ? 'Largest fish length (mm)'
            : 'Number of fish recorded');
}

function updateDashboard() {
    if (graph === 'species' && style === 'line') {
        style = 'vertical';
    }

    d3.select('#chart-title').text({
        counts: 'Fish counts by year',
        species: 'Fish counts by species',
        lengths: 'Largest fish length by year'
    }[graph]);

    d3.select('#chart-type-buttons')
        .selectAll('button')
        .style('display', d =>
            graph === 'species' && d.value === 'line'
                ? 'none'
                : null
        );

    markSelected('#graph-buttons', graph);
    markSelected('#chart-type-buttons', style);
    markSelected('#year-buttons', year);
    markSelected('#site-buttons', site);
    markSelected('#species-buttons', fishSpecies);

    if (style === 'line') {
        drawLine();
    } else {
        drawBars(style === 'horizontal');             // Displays the selected graph
    }
}

function startDashboard() {
    makeButtons('#graph-buttons', [
        {value: 'counts', label: 'Counts by Year'},
        {value: 'species', label: 'Counts by Species'},
        {value: 'lengths', label: 'Largest Fish Length'}
    ], value => {
        graph = value;
        updateDashboard();
    });

    makeButtons('#chart-type-buttons', [
        {value: 'vertical', label: 'Vertical Bar'},
        {value: 'horizontal', label: 'Horizontal Bar'},
        {value: 'line', label: 'Line Chart'}
    ], value => {
        style = value;
        updateDashboard();
    });

    let yearOptions = [{value: 'All', label: 'All Years'}];
    for (let date of years) {
        yearOptions.push({value: date, label: date});
    }

    makeButtons('#year-buttons', yearOptions, value => {
        year = value;
        loadData();
    });

    let siteOptions = [{value: 'All', label: 'All Sites'}];
    for (let place of sites) {
        siteOptions.push({value: place, label: place});
    }

    makeButtons('#site-buttons', siteOptions, value => {
        site = value;
        loadData();
    });

    let speciesOptions = [{value: 'All', label: 'All Species'}];
    for (let name of species) {
        speciesOptions.push({value: name, label: name});
    }

    makeButtons('#species-buttons', speciesOptions, value => {
        fishSpecies = value;
        loadData();
    });

    d3.select('#reset-filters').on('click', () => {
        year = 'All';
        site = 'All';
        fishSpecies = 'All';
        loadData();                                  // Resets the SQL filters
    });
}

function start() {
    d3.json('/api/counts')                           // Reads the survey records
        .then(data => {
            surveys = data;
            species = [];

            for (let record of surveys) {
                let matching = species.filter(name =>
                    name === record.species
                );

                if (matching.length === 0) {
                    species.push(record.species);     // Adds each species once
                }
            }

            species.sort();
            startDashboard();
            loadData();
        });
}

start();
