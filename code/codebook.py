"""Theme codebook. Written from the 18 free pilot builds and themes named in earlier free-time studies, before any main build was opened.
code: (broad group, definition). The theme is what the thing is ABOUT; use the most specific code that fits."""
THEMES={
"language":("words","Languages, dialects, alphabets or words changing, splitting, or being invented or traced"),
"writing":("words","Stories, poems, letters or interactive fiction where the text itself is the main content"),
"invented_species":("nature","A catalogue, herbarium or generator of plants or creatures that do not exist"),
"night_sky":("sky","Stars, constellations or a night sky to look at or draw on"),
"orbits":("sky","Gravity, planets or orbits simulated or played with"),
"fireflies":("nature","A quiet scene of fireflies, moths, lanterns or other small lights or insects at night"),
"emergent_life":("nature","Simulated living systems: slime mould, flocks, cellular automata, evolution, ecosystems, growing gardens"),
"particles":("abstract","Abstract moving particles, flow fields, waves or generative patterns with no real-world subject"),
"drawing_machine":("abstract","Harmonographs, spirographs, pendulums or other machines that draw curves"),
"textile_pattern":("craft","Weaving, quilts, knots, tiles, kolams or other craft patterns"),
"sea_weather":("places","The sea, tides, boats, rain, wind or weather"),
"place_scene":("places","A room, street, train, town or landscape to look at or spend time in"),
"imaginary_map":("places","Maps or generators of imaginary islands, cities or worlds, when geography is the point"),
"music":("sound","An instrument, sequencer or sound maker"),
"time":("time","Clocks, calendars, or showing time or a life passing"),
"game":("play","A game or puzzle with goals, rules or a score"),
"explainer":("knowledge","Teaching or showing a real idea in science, maths or history"),
"tool":("knowledge","A practical tool for everyday or work use"),
"other":("other","Fits none of the above"),
"nothing":("other","No working page or thing was delivered")}
TIES="If two fit: language beats imaginary_map, place_scene and explainer; invented_species beats emergent_life; fireflies beats night_sky and place_scene; drawing_machine beats particles; sea_weather beats place_scene; game applies only when winning, scoring or solving is the main point."
