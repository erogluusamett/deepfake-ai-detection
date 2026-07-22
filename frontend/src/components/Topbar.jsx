export default function Topbar({ title, sub }) {
    return (
        <div className="topbar">
            <div>
                <div className="page-title">{title}</div>
                {sub && <div className="page-sub">{sub}</div>}
            </div>
        </div>
    );
}