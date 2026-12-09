import Gallery from "../components/Gallery.jsx";

const GalleryPage = () => {
	return (
		<div className="pb-14 space-y-12">
			<title>Gallery — ARV Foundation</title>
			<meta
				name="description"
				content="Photos and field moments from ARV Foundation's community drives, education programs, and relief campaigns."
			/>
			<Gallery />
		</div>
	);
};

export default GalleryPage;