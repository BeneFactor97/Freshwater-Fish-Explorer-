
-- Create the fish counts table
DROP TABLE IF EXISTS counts;

CREATE TABLE counts (
    site_id text,
    site text,
    year text,
    species text,
    count text
);

-- Create the fish lengths table
DROP TABLE IF EXISTS lengths;

CREATE TABLE lengths (
    site text,
    year text,
    species text,
    length integer
);
