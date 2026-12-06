-- Schema generated from CivicTrack baseline b2c7d80 using SQLAlchemy and SQLite.
BEGIN TRANSACTION;
CREATE TABLE categories (
	id INTEGER NOT NULL, 
	name VARCHAR NOT NULL, 
	icon VARCHAR, 
	base_weight INTEGER, 
	department VARCHAR, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);
CREATE TABLE complaint_updates (
	id INTEGER NOT NULL, 
	complaint_id INTEGER, 
	author_name VARCHAR, 
	message TEXT NOT NULL, 
	new_status VARCHAR(12), 
	created_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(complaint_id) REFERENCES complaints (id)
);
CREATE TABLE complaints (
	id INTEGER NOT NULL, 
	reference_code VARCHAR, 
	title VARCHAR NOT NULL, 
	description TEXT NOT NULL, 
	category_id INTEGER, 
	reporter_id INTEGER, 
	reporter_name VARCHAR, 
	location_text VARCHAR, 
	latitude FLOAT, 
	longitude FLOAT, 
	image_path VARCHAR, 
	status VARCHAR(12), 
	priority VARCHAR(8), 
	priority_score INTEGER, 
	upvotes INTEGER, 
	is_anonymous BOOLEAN, 
	possible_duplicate_of INTEGER, 
	assigned_department VARCHAR, 
	created_at DATETIME, 
	updated_at DATETIME, 
	resolved_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(category_id) REFERENCES categories (id), 
	FOREIGN KEY(reporter_id) REFERENCES users (id), 
	FOREIGN KEY(possible_duplicate_of) REFERENCES complaints (id)
);
CREATE TABLE upvotes (
	id INTEGER NOT NULL, 
	complaint_id INTEGER, 
	voter_fingerprint VARCHAR, 
	PRIMARY KEY (id), 
	FOREIGN KEY(complaint_id) REFERENCES complaints (id)
);
CREATE TABLE users (
	id INTEGER NOT NULL, 
	name VARCHAR NOT NULL, 
	email VARCHAR NOT NULL, 
	hashed_password VARCHAR NOT NULL, 
	role VARCHAR(7), 
	department VARCHAR, 
	created_at DATETIME, 
	PRIMARY KEY (id)
);
CREATE INDEX ix_users_id ON users (id);
CREATE UNIQUE INDEX ix_users_email ON users (email);
CREATE INDEX ix_categories_id ON categories (id);
CREATE UNIQUE INDEX ix_complaints_reference_code ON complaints (reference_code);
CREATE INDEX ix_complaints_id ON complaints (id);
CREATE INDEX ix_complaint_updates_id ON complaint_updates (id);
CREATE INDEX ix_upvotes_id ON upvotes (id);
CREATE INDEX ix_upvotes_voter_fingerprint ON upvotes (voter_fingerprint);
COMMIT;
